# (Dez)informační slovnícheck – web

Web běží na **GitHub Pages** a je postavený v **Jekyllu**. Ten GitHub sestaví sám, takže nemusíš nic instalovat.
Obsah se upravuje v administraci **Pages CMS**, není potřeba sahat do kódu.

## 1. Nahrání do repozitáře (jednorázově)

1. Ze současného repa **smaž staré soubory**: `index.html`, `slovnicek.html`, `blog.html`, `vyukove-materialy.html`, `hry.html`, `o-nas.html`, `rozcestnik.html`, `kontakt.html`, `style.css`, `script.js`, `dictionary-data.js`, `blog-data.js`, `materials-data.js`, `games-data.js` a `Thumbs.db`.
   - **Soubor `CNAME` nech, jak je.** V zipu je stejný (`dezinformacnislovnicheck.cz`).
   - Složku `assets/` klidně přepiš, protože logo v ní je i v novém zipu.
2. Nahraj **celý obsah zipu** do kořene repa. Počítají se i skryté soubory `.pages.yml` a `.gitignore` (na Macu je zobrazíš zkratkou Cmd+Shift+.).
3. Na GitHubu zkontroluj *Settings → Pages*: Source = „Deploy from a branch“, větev `main`, složka `/ (root)`.
4. Za 1–2 minuty je web venku. Průběh sestavení vidíš v záložce **Actions**.

## 2. Administrace (Pages CMS)

1. Otevři **https://app.pagescms.org** a přihlas se přes GitHub. Musí to být účet, který má k repu `dezinfo-slovnicheck/web` právo zápisu.
2. Při prvním přihlášení schval přístup aplikace k repozitáři. Pokud repo patří organizaci, musí to jednou schválit její admin.
3. Vyber repo `dezinfo-slovnicheck/web`. Vlevo uvidíš **Blog, Slovníček, Výukové materiály, Hry, Tým, Rozcestník a Nastavení webu**.
4. **Nový článek:** Blog → *Add an entry* → vyplň název, datum, autora, perex, text → *Save*. Za minutu je článek na webu s vlastní adresou `/blog/nazev-clanku/`.
5. **Obrázky** se nahrávají přes administraci do `assets/img/uploads/`.

Každé uložení v administraci je commit v repu. Když se něco pokazí, jde to v historii vrátit.

## 3. Kontaktní formulář (Formspree, zdarma)

1. Na **https://formspree.io** se zaregistruj e-mailem `dezinformacnislovnicek@gmail.com`.
2. Vytvoř formulář *New form*. Dostaneš adresu typu `https://formspree.io/f/xyzabcde`.
3. V administraci otevři *Nastavení webu* a do pole **Formspree ID** vlož jen `xyzabcde`.
4. První zprávu musíš jednou potvrdit v e-mailu od Formspree.

Dokud ID nevyplníš, formulář po odeslání otevře e-mail s předvyplněnou zprávou.

## 4. Statistiky návštěvnosti (GoatCounter, bez cookies)

1. Zaregistruj se na **https://www.goatcounter.com** a jako kód webu zadej třeba `slovnicheck`.
2. V *Nastavení webu* vyplň pole **GoatCounter** (`slovnicheck`).
3. Statistiky pak najdeš na `https://slovnicheck.goatcounter.com`. GoatCounter nepoužívá cookies, takže cookie lišta není potřeba.

## 5. Přechod na novou doménu slovnicheck.cz

1. Kup `slovnicheck.cz` (třeba na Wedosu, kde už máte tu starou).
2. V DNS nové domény nastav:
   - `A` záznamy pro `@`: `185.199.108.153`, `185.199.109.153`, `185.199.110.153`, `185.199.111.153`
   - `CNAME` pro `www`: `dezinfo-slovnicheck.github.io`
3. V repu změň obsah souboru `CNAME` na `slovnicheck.cz`. V *Nastavení webu* změň **Adresu webu** na `https://slovnicheck.cz`.
4. Na GitHubu v *Settings → Pages* počkej na certifikát a zapni **Enforce HTTPS**.
5. **Starou doménu přesměruj.** GitHub Pages umí na jedno repo jen jednu doménu, proto:
   - založ nové repo (třeba `presmerovani`) a nahraj do něj soubory ze složky `_presmerovani/`,
   - zapni v něm GitHub Pages s doménou `dezinformacnislovnicheck.cz` (DNS staré domény zůstává, jak je).

   Každá stará adresa pak skočí na stejnou stránku na nové doméně, třeba `…/slovnicek.html#hoax` → `slovnicheck.cz/slovnicek.html#hoax`.
   Alternativa: pokud Wedos nabízí přesměrování domény (301) se zachováním cesty, stačí to nastavit tam.
6. Ve **Google Search Console** přidej novou doménu a odešli `https://slovnicheck.cz/sitemap.xml`.

## Struktura

| Kde | Co |
|---|---|
| `_posts/` | články blogu (1 soubor = 1 článek) |
| `_materialy/`, `_hry/` | výukové materiály a hry |
| `_data/slovnik.yml` | pojmy a argumentační fauly |
| `_data/tym.yml`, `_data/odkazy.yml` | tým a rozcestník |
| `_layouts/`, `_includes/` | šablony: hlavička, patička a vzhled článku jsou jen na jednom místě |
| `assets/css/style.css`, `assets/js/script.js` | vzhled a chování |
| `assets/img/` | obrázky (vše už je u nás, nic se nenačítá z Webnode) |
| `_config.yml` | nastavení webu |
| `.pages.yml` | nastavení administrace |
| `ZMENY.md` | seznam oprav v textech a věcí k doplnění |

## Odkazy na pojmy

Každý pojem má vlastní adresu, např. `slovnicek.html#clickbait` nebo `slovnicek.html#slameny-panak-straw-man`.
Adresa vznikne z názvu pojmu bez diakritiky. Odkaz zkopíruješ tlačítkem 🔗, které se ukáže po najetí na kartičku.
V článku na pojem odkážeš normálním odkazem na `/slovnicek.html#nazev-pojmu`.
Odkaz na fauly jako celek je `/slovnicek.html#fauly`.

## Náhled u sebe (nepovinné)

```
gem install jekyll -v 3.10.0 jekyll-seo-tag jekyll-sitemap kramdown-parser-gfm webrick
jekyll serve
```
Pak otevři http://localhost:4000.
