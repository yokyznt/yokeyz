namespace Yokeyz.Dispositivos;

static class Lzma
{
    public static byte[] Descomprimir(byte[] d)
    {
        if (d.Length > 6 && d[0] == 0xFD && d[1] == 0x37 && d[2] == 0x7A && d[3] == 0x58 && d[4] == 0x5A && d[5] == 0x00) return Xz(d);
        if (d.Length < 13) throw new InvalidDataException("LZMA inválido");
        var dec = new Decodificador();
        dec.Propiedades(d[0]);
        long tam = BitConverter.ToInt64(d, 5);
        dec.Reiniciar();
        dec.Bloque(d, 13, d.Length - 13, tam < 0 ? long.MaxValue : tam);
        return dec.Salida.ToArray();
    }

    static byte[] Xz(byte[] d)
    {
        int pos = 12;
        int tamCab = (d[pos] + 1) * 4;
        int banderas = d[pos + 1];
        int q = pos + 2;
        if ((banderas & 0x40) != 0) Vli(d, ref q);
        if ((banderas & 0x80) != 0) Vli(d, ref q);
        if ((banderas & 3) != 0) throw new InvalidDataException("XZ con varios filtros");
        if (Vli(d, ref q) != 0x21) throw new InvalidDataException("XZ sin LZMA2");
        pos += tamCab;
        return Lzma2(d, pos);
    }

    static long Vli(byte[] d, ref int p)
    {
        long v = 0; int s = 0;
        while (true) { byte b = d[p++]; v |= (long)(b & 0x7F) << s; if ((b & 0x80) == 0) return v; s += 7; }
    }

    public static byte[] Lzma2(byte[] d, int pos)
    {
        var dec = new Decodificador();
        while (pos < d.Length)
        {
            int c = d[pos++];
            if (c == 0) break;
            if (c == 1 || c == 2)
            {
                int n = (d[pos] << 8 | d[pos + 1]) + 1; pos += 2;
                for (int i = 0; i < n; i++) dec.Salida.Add(d[pos + i]);
                pos += n;
                continue;
            }
            if (c < 0x80) throw new InvalidDataException("LZMA2 inválido");
            int sinComp = ((c & 0x1F) << 16 | d[pos] << 8 | d[pos + 1]) + 1;
            int comp = (d[pos + 2] << 8 | d[pos + 3]) + 1;
            pos += 4;
            int reinicio = (c >> 5) & 3;
            if (reinicio >= 2) dec.Propiedades(d[pos++]);
            if (reinicio >= 1) dec.Reiniciar();
            dec.Bloque(d, pos, comp, sinComp);
            pos += comp;
        }
        return dec.Salida.ToArray();
    }

    sealed class Decodificador
    {
        public readonly List<byte> Salida = new();
        int lc, lp, pb;
        ushort[] lit = Array.Empty<ushort>();
        readonly ushort[] esMatch = new ushort[192], esRep = new ushort[12], esRepG0 = new ushort[12], esRepG1 = new ushort[12], esRepG2 = new ushort[12], esRep0Largo = new ushort[192];
        readonly ushort[][] ranura = Enumerable.Range(0, 4).Select(_ => new ushort[64]).ToArray();
        readonly ushort[] posiciones = new ushort[115], alineado = new ushort[16];
        readonly Largo largo = new(), largoRep = new();
        int estado;
        uint r0, r1, r2, r3;
        byte[] buf = Array.Empty<byte>();
        int p, fin;
        uint rango, codigo;

        public void Propiedades(byte b) { lc = b % 9; b /= 9; lp = b % 5; pb = b / 5; }

        public void Reiniciar()
        {
            lit = new ushort[0x300 << (lc + lp)];
            foreach (var a in new[] { lit, esMatch, esRep, esRepG0, esRepG1, esRepG2, esRep0Largo, posiciones, alineado }.Concat(ranura)) Array.Fill(a, (ushort)1024);
            largo.Iniciar(); largoRep.Iniciar();
            estado = 0; r0 = r1 = r2 = r3 = 0;
        }

        byte Sig() => p < fin ? buf[p++] : (byte)0;

        void Normalizar() { if (rango < 1u << 24) { rango <<= 8; codigo = codigo << 8 | Sig(); } }

        public int Bit(ushort[] a, int i)
        {
            uint lim = (rango >> 11) * a[i];
            int r;
            if (codigo < lim) { rango = lim; a[i] += (ushort)((2048 - a[i]) >> 5); r = 0; }
            else { rango -= lim; codigo -= lim; a[i] -= (ushort)(a[i] >> 5); r = 1; }
            Normalizar();
            return r;
        }

        uint Directos(int n)
        {
            uint res = 0;
            for (; n > 0; n--)
            {
                rango >>= 1; codigo -= rango;
                uint t = 0 - (codigo >> 31);
                codigo += rango & t;
                res = (res << 1) + (t + 1);
                Normalizar();
            }
            return res;
        }

        public int Arbol(ushort[] a, int baseI, int n) { int m = 1; for (int i = 0; i < n; i++) m = (m << 1) + Bit(a, baseI + m); return m - (1 << n); }

        int ArbolInverso(ushort[] a, int baseI, int n) { int m = 1, s = 0; for (int i = 0; i < n; i++) { int b = Bit(a, baseI + m); m = (m << 1) + b; s |= b << i; } return s; }

        byte Atras(uint dist) => Salida[Salida.Count - 1 - (int)dist];

        public void Bloque(byte[] d, int inicio, int n, long sinComp)
        {
            buf = d; p = inicio; fin = inicio + n;
            rango = 0xFFFFFFFF; codigo = 0;
            for (int i = 0; i < 5; i++) codigo = codigo << 8 | Sig();
            long hecho = 0;
            while (hecho < sinComp)
            {
                int ps = Salida.Count & ((1 << pb) - 1);
                if (Bit(esMatch, (estado << 4) + ps) == 0)
                {
                    int previo = Salida.Count > 0 ? Salida[^1] : 0;
                    int b0 = 0x300 * (((Salida.Count & ((1 << lp) - 1)) << lc) + (previo >> (8 - lc)));
                    int s = 1;
                    if (estado >= 7)
                    {
                        int mb = Atras(r0);
                        while (s < 0x100)
                        {
                            int bm = (mb >> 7) & 1; mb <<= 1;
                            int bit = Bit(lit, b0 + ((1 + bm) << 8) + s);
                            s = s << 1 | bit;
                            if (bm != bit) break;
                        }
                    }
                    while (s < 0x100) s = s << 1 | Bit(lit, b0 + s);
                    Salida.Add((byte)s);
                    estado = estado < 4 ? 0 : estado < 10 ? estado - 3 : estado - 6;
                    hecho++;
                    continue;
                }
                int len;
                if (Bit(esRep, estado) != 0)
                {
                    if (Salida.Count == 0) throw new InvalidDataException("LZMA inválido");
                    if (Bit(esRepG0, estado) == 0)
                    {
                        if (Bit(esRep0Largo, (estado << 4) + ps) == 0)
                        {
                            estado = estado < 7 ? 9 : 11;
                            Salida.Add(Atras(r0)); hecho++;
                            continue;
                        }
                    }
                    else
                    {
                        uint dist;
                        if (Bit(esRepG1, estado) == 0) dist = r1;
                        else
                        {
                            if (Bit(esRepG2, estado) == 0) dist = r2;
                            else { dist = r3; r3 = r2; }
                            r2 = r1;
                        }
                        r1 = r0; r0 = dist;
                    }
                    len = largoRep.Leer(this, ps);
                    estado = estado < 7 ? 8 : 11;
                }
                else
                {
                    r3 = r2; r2 = r1; r1 = r0;
                    len = largo.Leer(this, ps);
                    estado = estado < 7 ? 7 : 10;
                    r0 = Distancia(len);
                    if (r0 == 0xFFFFFFFF) break;
                    if (r0 >= Salida.Count) throw new InvalidDataException("LZMA inválido");
                }
                len += 2;
                for (int i = 0; i < len && hecho < sinComp; i++) { Salida.Add(Atras(r0)); hecho++; }
            }
        }

        uint Distancia(int len)
        {
            int ls = Math.Min(len, 3);
            int slot = Arbol(ranura[ls], 0, 6);
            if (slot < 4) return (uint)slot;
            int nd = (slot >> 1) - 1;
            uint dist = (uint)((2 | (slot & 1)) << nd);
            if (slot < 14) dist += (uint)ArbolInverso(posiciones, (int)dist - slot, nd);
            else
            {
                dist += Directos(nd - 4) << 4;
                dist += (uint)ArbolInverso(alineado, 0, 4);
            }
            return dist;
        }
    }

    sealed class Largo
    {
        readonly ushort[] eleccion = new ushort[2], bajo = new ushort[16 * 8], medio = new ushort[16 * 8], alto = new ushort[256];
        public void Iniciar() { foreach (var a in new[] { eleccion, bajo, medio, alto }) Array.Fill(a, (ushort)1024); }
        public int Leer(Decodificador d, int ps)
        {
            if (d.Bit(eleccion, 0) == 0) return d.Arbol(bajo, ps << 3, 3);
            if (d.Bit(eleccion, 1) == 0) return 8 + d.Arbol(medio, ps << 3, 3);
            return 16 + d.Arbol(alto, 0, 8);
        }
    }
}
