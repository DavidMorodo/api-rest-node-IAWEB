const puppeteer = require('puppeteer');
const fs = require('fs');

const BASE_URL = 'https://www.scharlab.com/lab/es/soporte/blog/';
const resultados = [];

(async () => {
  const browser = await puppeteer.launch({ headless: 'new' });
  const page = await browser.newPage();
  await page.goto(BASE_URL, { waitUntil: 'domcontentloaded' });

  let paginaActual = 1;

  while (true) {
    console.log(`🔎 Página ${paginaActual}: Extrayendo artículos...`);

    const postUrls = await page.evaluate(() => {
      const enlaces = Array.from(document.querySelectorAll('h4 a'));
      return enlaces.map(el => el.href);
    });

    if (postUrls.length === 0) {
      console.log(`✅ No se encontraron artículos en esta página. Fin del scraping.`);
      break;
    }

    for (const url of postUrls) {
      try {
        await page.goto(url, { waitUntil: 'domcontentloaded' });

        const data = await page.evaluate(() => {
          const titulo = document.querySelector('title')?.innerText || '';
          const contenido =
            document.querySelector('main article')?.innerText ||
            document.querySelector('.entry-content')?.innerText ||
            document.querySelector('.blog-detail__body')?.innerText ||
            '';
          return { titulo, contenido };
        });

        resultados.push({
          url,
          titulo: data.titulo,
          contenido: data.contenido
        });

        console.log(`📄 Guardado: ${data.titulo}`);
      } catch (error) {
        console.warn(`❌ Error accediendo a: ${url}`, error.message);
      }
    }

    // Volvemos a la página del blog para buscar el botón "Siguiente"
    await page.goto(BASE_URL, { waitUntil: 'domcontentloaded' });

    // Hacemos clic en el botón de la siguiente página
    const tieneSiguiente = await page.evaluate(() => {
      const siguiente = document.querySelector('.pagination-filter.pagination a.next page-numbers');
      if (siguiente) {
        siguiente.scrollIntoView();
        siguiente.click();
        return true;
      }
      return false;
    });

    if (!tieneSiguiente) {
      console.log('✅ No se encontró botón de "Siguiente". Fin del scraping.');
      break;
    }

    await page.waitForNavigation({ waitUntil: 'domcontentloaded' });
    paginaActual++;
  }

  await browser.close();

  // Guardar en archivo JSON
  fs.writeFileSync('blog_scharlab.json', JSON.stringify(resultados, null, 2), 'utf-8');
  console.log(`💾 Guardado en blog_scharlab.json`);
})();