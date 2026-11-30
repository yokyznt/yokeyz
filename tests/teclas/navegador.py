import asyncio, json, sys
from playwright.async_api import async_playwright

CAP = 'D:/Trabajos/Proyectos/yokeyz/tests/teclas/'
FN = {0: [10, 2, 0, 0], 6: [3, 0, 112, 0], 9: [10, 5, 1, 0], 11: [10, 3, 0, 0], 12: [3, 0, 111, 0], 15: [10, 5, 0, 0], 16: [13, 8, 1, 0], 18: [0, 0, 227, 7], 22: [13, 8, 2, 0], 24: [10, 24, 227, 43], 28: [13, 8, 0, 0], 30: [0, 0, 227, 55], 34: [13, 8, 3, 0], 36: [0, 0, 70, 0], 42: [3, 0, 182, 0], 48: [3, 0, 205, 0], 54: [3, 0, 181, 0], 60: [3, 0, 226, 0], 66: [3, 0, 234, 0], 72: [3, 0, 233, 0], 74: [10, 12, 0, 0], 77: [13, 3, 1, 0], 80: [13, 1, 0, 0], 81: [13, 5, 0, 0], 82: [13, 2, 1, 0], 83: [13, 2, 2, 0], 89: [13, 3, 2, 0]}


async def tecla(pg, i):
    await pg.click(f'.tk-tecla[data-i="{i}"]')
    await pg.wait_for_timeout(250)


async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path="C:/Users/yokis/AppData/Local/ms-playwright/chromium-1248/chrome-win64/chrome.exe")
        pg = await b.new_page(viewport={'width': 1400, 'height': 1000})
        errores = []
        pg.on('pageerror', lambda e: errores.append(str(e)))
        pg.on('console', lambda m: m.type == 'error' and errores.append(m.text))
        await pg.goto('http://localhost:8767/index.html')
        await pg.evaluate("localStorage.setItem('yk-tema','oscuro')")
        await pg.reload()
        await pg.wait_for_timeout(1200)
        await pg.evaluate("c => yk.llamar('fn.poner', {so: 0, cambios: c})", [{'i': i, 'valor': v} for i, v in FN.items()])
        await pg.evaluate("App.ir('teclas')")
        await pg.wait_for_timeout(1200)
        await tecla(pg, 9)
        await pg.click('.grupo:has-text("Ratón")')
        await pg.click('.cat-tecla:has-text("Rueda ↑")')
        await pg.wait_for_timeout(500)
        r = {'A→': await pg.locator('.asignado .tenue').inner_text()}
        await tecla(pg, 15)
        await pg.click('.grupo:has-text("Letras")')
        await pg.click('.mods .grupo:has-text("Ctrl")')
        await pg.click('.mods .grupo:has-text("Shift")')
        await pg.click('.cat-tecla[title="T"]')
        await pg.wait_for_timeout(500)
        r['S→'] = await pg.locator('.asignado .tenue').inner_text()
        r['matrizS'] = await pg.evaluate("yk.llamar('teclas.leer',{capa:0}).then(m=>m.matriz[15])")
        await tecla(pg, 21)
        await pg.click('.grupo:has-text("Macros")')
        await pg.click('.mods .grupo:has-text("Mantener")')
        await pg.click('.cat-tecla[title="M3"]')
        await pg.wait_for_timeout(500)
        r['D→'] = await pg.locator('.asignado .tenue').inner_text()
        r['matrizD'] = await pg.evaluate("yk.llamar('teclas.leer',{capa:0}).then(m=>m.matriz[21])")
        await pg.click('button:has-text("Grabar")')
        await pg.keyboard.type('hola', delay=60)
        await pg.keyboard.press('Enter')
        await pg.click('button:has-text("Detener")')
        await pg.wait_for_timeout(300)
        r['eventos'] = await pg.locator('.eventos li').count()
        await pg.click('button:has-text("Guardar macro")')
        await pg.wait_for_timeout(600)
        r['macro'] = await pg.evaluate("yk.llamar('macros.leer',{n:0}).then(m=>m.eventos.length)")
        await pg.click('.sg-opcion:has-text("Fn")')
        await pg.wait_for_timeout(900)
        await tecla(pg, 24)
        r['F4 Fn→'] = await pg.locator('.asignado .tenue').inner_text()
        r['etiquetasFn'] = await pg.evaluate("[...document.querySelectorAll('.tk-tecla')].filter(k=>k.querySelector('.tk-et')&&k.querySelector('.tk-et').textContent).length")
        await pg.wait_for_timeout(1500)
        await pg.screenshot(path=CAP + 'teclas_oscuro.png', full_page=True)
        await pg.evaluate("document.documentElement.dataset.tema='claro'")
        await pg.click('.grupo:has-text("Luz")')
        await pg.wait_for_timeout(1500)
        await pg.screenshot(path=CAP + 'teclas_claro.png', full_page=True)
        r['errores'] = errores
        print(json.dumps(r, ensure_ascii=False, indent=1))
        await b.close()

asyncio.run(main())
