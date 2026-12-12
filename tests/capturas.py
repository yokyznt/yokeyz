import asyncio, sys, os
from playwright.async_api import async_playwright

SAL = sys.argv[1] if len(sys.argv) > 1 else 'cap'
PAGS = sys.argv[2].split(',') if len(sys.argv) > 2 else ['escenas', 'pintar', 'teclas', 'magnetico', 'ajustes']
TEMAS = sys.argv[3].split(',') if len(sys.argv) > 3 else ['oscuro']
FAMILIA = sys.argv[4] if len(sys.argv) > 4 else ''

async def main():
    os.makedirs(SAL, exist_ok=True)
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=os.environ.get("CHROME"))
        pg = await b.new_page(viewport={'width': 1280, 'height': 820})
        errores = []
        pg.on('pageerror', lambda e: errores.append(str(e)))
        pg.on('console', lambda m: errores.append(m.text) if m.type == 'error' else None)
        for tema in TEMAS:
            await pg.goto('http://localhost:8765/index.html' + ('?familia=' + FAMILIA if FAMILIA else ''))
            await pg.evaluate(f"localStorage.setItem('yk-tema','{tema}')")
            await pg.reload()
            await pg.wait_for_timeout(900)
            for pid in PAGS:
                await pg.evaluate(f"App.ir('{pid}')")
                await pg.wait_for_timeout(1300)
                await pg.screenshot(path=f'{SAL}/{pid}-{tema}.png')
                alto = await pg.evaluate("document.getElementById('principal').scrollHeight")
                if alto > 900:
                    await pg.evaluate("document.getElementById('principal').scrollTop = 99999")
                    await pg.wait_for_timeout(400)
                    await pg.screenshot(path=f'{SAL}/{pid}-{tema}-abajo.png')
        print('ERRORES', errores[:20])
        await b.close()

asyncio.run(main())
