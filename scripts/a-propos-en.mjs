/**
 * LE TEXTE ANGLAIS DE LA PAGE « À PROPOS », traduction de `a-propos-fr.mjs`,
 * section par section : voir les règles en tête de ce fichier-là.
 */
import { echappe } from './echappe.mjs';

export const nom = 'About';
export const catalogue = 'Catalogue';
export const titre = compte => `About ${compte} (GuiiuG): who, why, and your data`;
export const description = compte =>
  `Who publishes the apps by ${compte} (GuiiuG), why they are free and open source, and what each one does with your data.`;
export const h1 = compte => `About ${echappe(compte)}`;
export const chapeau = compte =>
  `${echappe(compte)}, also known as GuiiuG, publishes the apps in this catalogue. Who is behind them, why they exist, and what each one does with your data.`;

export const et = 'and';
export const toutesSauf = noms => `All web apps except ${noms}`;

function mesure(f) {
  const effacer = `clear the site data in your browser, which also clears the data of every app in the family, all served from the same address (${f.hote}), sign-ins included`;
  const oubli = f.avecOubli.length
    ? ` ${f.oubliPartout ? 'Withdrawing' : `In ${f.noms(f.avecOubli)}, withdrawing`} also removes PostHog’s visitor identifier from the browser.`
    : '';
  const revoir = f.avecRetrait.length
    ? `Your choice is kept for thirteen months and can be changed at any time: ${
        f.retraitPartout
          ? 'each app has, in its settings or the screen that serves as such,'
          : `${f.noms(f.avecRetrait)} have, in their settings or the screen that serves as such,`
      } an audience measurement section. If you accepted, one click withdraws your consent and stops the measurement, without asking you again; if you declined, you can ask for the question again.${oubli}${
        f.retraitPartout ? '' : ` For ${f.noms(f.sansRetrait)}, you still have to ${effacer}.`
      }`
    : `Your choice is kept for thirteen months; to change it sooner, you have to ${effacer}.`;
  const commun = f.projetCommun
    ? ` The choice applies to the app where you make it: withdrawing it in one does not withdraw it in the others. The visitor identifier, however, is shared by the apps that measure: they write to the same PostHog project and store it under the same name, in the storage of ${f.hote}. Accepting in two apps means being the same visitor in both${
        f.avecOubli.length
          ? `; ${f.oubliPartout ? 'withdrawing' : `in ${f.noms(f.avecOubli)}, withdrawing`} removes that identifier from the browser for all of them, and an app where consent still stands creates a new one the next time it opens`
          : ''
      }.`
    : '';
  return revoir + commun;
}

function sections(f) {
  const { aussi, liens, noms } = f;
  const { local, sansSaisie, supabase, firebase, outils, bureau, extensions } = f.releve.stockage;
  return [
    aussi(
      local,
      `
      <h3>Stored on your device</h3>
      <p>${liens(local)} keep what you enter in your browser’s storage (<code>localStorage</code> or IndexedDB), on your device, with no account and no online database. Clearing the site data in your browser deletes it, along with the data of every app in the family (see above). What does leave the device (external services, audience measurement, errors) is described below.${aussi(
        ['mister-molkky'],
        ` Mister Mölkky has two options that go through Supabase, without an account: live mode, where the shared game, player names included, can be read with its six-character code, so by anyone who was given it, and disappears 24 hours after the last throw; and sync between your devices, readable by whoever holds its key.`
      )}</p>`
    ),
    aussi(
      sansSaisie,
      `
      <h3>Nothing to enter</h3>
      <p>${liens(sansSaisie)} shows a contribution calendar that is already public and asks you for nothing: only your settings, language and theme, stay in the browser.</p>`
    ),
    aussi(
      supabase,
      `
      <h3>Synced through Supabase</h3>
      <p>${liens(supabase)} store in <a href="https://supabase.com/">Supabase</a>, a hosted database service, what they share between your devices or between the members of a group.${aussi(
        f.releve.compteObligatoire,
        ` ${noms(f.releve.compteObligatoire)} require an account${aussi(
          ['miss-uwh', 'mister-doc'],
          ': in Miss UWH, clubs create their members’ accounts, and in Mister Doc, an administrator approves each sign-up'
        )}.`
      )}${aussi(
        f.releve.compteFacultatif,
        ` ${noms(f.releve.compteFacultatif)} work without an account: your data then stays on the device, and an optional account syncs it.`
      )}</p>${aussi(
        ['miss-arcade', 'miss-bonus-quest', 'mister-miss-koh', 'mister-uwh-tactic'],
        `
      <ul>${aussi(
        ['miss-arcade'],
        `
        <li>Miss Arcade is played without an account; only the organiser of the game has one. Players leave their contact details only if they tick the consent box: the organiser can read them, and chooses how long they are kept, from 30 days to 5 years.</li>`
      )}${aussi(
        ['miss-bonus-quest'],
        `
        <li>Miss Bonus Quest: the invitation code of a synced household is enough to read it, first names included, without an account.</li>`
      )}${aussi(
        ['mister-miss-koh'],
        `
        <li>Mister &amp; Miss Koh: photo sharing, which is optional, leaves the picture on the server until it is first opened, for one day at most.</li>`
      )}${aussi(
        ['mister-uwh-tactic'],
        `
        <li>Mister UWH Tactic: a shared play travels in the link itself, in the part of the address that the browser does not send to the server.</li>`
      )}
      </ul>`
      )}`
    ),
    aussi(
      firebase,
      `
      <h3>Synced through Firebase</h3>
      <p>${liens(firebase)} sync in real time through <a href="https://firebase.google.com/">Firebase</a>, Google’s service, under an anonymous identity created automatically: no sign-up.${aussi(
        ['miss-ticket-pwa'],
        ' Miss Ticket only asks for a nickname.'
      )}${aussi(['mister-puzzle'], ' A Mister Puzzle game, photos included, can be read by anyone who knows its code.')}</p>`
    ),
    aussi(
      outils,
      `
      <h3>Tools for your own Supabase projects</h3>
      <p>${liens(outils)} have no database of their own: they act on <em>your</em> Supabase projects, with the access you give them, and their calls to Supabase’s management API go through a relay run by the project.${aussi(
        ['miss-supatool'],
        ' Miss Supatool keeps your keys in memory and never saves them.'
      )}${aussi(
        ['miss-supaboss'],
        ' Miss Supaboss opens on demo data; in real mode, your access token is kept in the browser, unencrypted unless you turn its encryption on.'
      )}</p>`
    ),
    aussi(
      bureau,
      `
      <h3>A desktop app</h3>
      <p>${liens(bureau)} keeps everything on the computer: its data in a local database, API keys encrypted by the system keychain. It only calls the services whose usage it tracks, with your keys, and has neither audience measurement nor error reporting.</p>`
    ),
    aussi(
      extensions,
      `
      <h3>${f.nb(extensions) === 1 ? 'A Firefox extension' : 'Firefox extensions'}</h3>
      <p>${liens(extensions)} install from Firefox Add-ons. ${
        f.nb(extensions) === 1 ? 'It keeps its' : 'They keep their'
      } settings and data in the browser; no audience measurement, no ads.</p>`
    ),
    f.nonRelevees.length
      ? `
      <p class="note">Not surveyed yet: ${f.enumere(f.nonRelevees.map(f.lien))}.</p>`
      : '',
  ].filter(Boolean);
}

function services(f) {
  const { aussi, noms } = f;
  return [
    aussi(
      ['mister-cim10'],
      `<li>Mister CIM10 sends the text to be coded to the WHO classification API (<code>id.who.int</code>), through a relay run by the project; its voice dictation, if you accept it, uses the browser’s speech recognition service.</li>`
    ),
    aussi(
      ['miss-genius'],
      `<li>Miss Genius, if you import your grades from Pronote, sends the school’s address, the username and the password you enter to a relay run by the project, which queries Pronote on your behalf.</li>`
    ),
    aussi(
      ['miss-devises'],
      `<li>Miss Devises reads its rates from <code>api.frankfurter.dev</code>, <code>cdn.jsdelivr.net</code> and <code>currency-api.pages.dev</code>: they see the visitor’s IP address and the dates requested, never an amount. Banknote photos, if you show them, come from Wikimedia Commons.</li>`
    ),
    aussi(
      ['miss-lookhouse'],
      `<li>Miss LookHouse sends the addresses you enter to the French national address database (<code>api-adresse.data.gouv.fr</code>).</li>`
    ),
    aussi(
      ['mister-family-map', 'mister-miss-koh'],
      `<li>Mister FamilyMap and Mister &amp; Miss Koh load their maps from OpenStreetMap; Mister FamilyMap also sends its place searches to Nominatim, its search service.</li>`
    ),
    aussi(
      ['miss-devises', 'miss-uwh', 'mister-qowa'],
      `<li>Miss Devises, Miss UWH and Mister Qowa can call an AI service with <em>your</em> key (Anthropic for the first; Anthropic, OpenAI, OpenRouter, Mistral or Groq for the second; Gemini or Anthropic for the third): the request goes from your browser straight to that provider.</li>`
    ),
    aussi(
      ['mister-doc'],
      `<li>Mister Doc sends its notifications, if you turn them on, through the browser’s notification service (Web Push).</li>`
    ),
    aussi(
      f.releve.googleFonts,
      `<li>${noms(f.releve.googleFonts)} load their fonts from Google Fonts, which therefore receives the visitor’s IP address.</li>`
    ),
  ].filter(Boolean);
}

export function corps(f) {
  const { compte, aussi, noms, enumere } = f;
  const svc = services(f);
  const applications = enumere(
    [
      `${f.nbWeb} installable web apps`,
      f.nbBureau && (f.nbBureau === 1 ? 'one desktop app' : `${f.nbBureau} desktop apps`),
      f.nbExtensions && (f.nbExtensions === 1 ? 'one Firefox extension' : `${f.nbExtensions} Firefox extensions`),
    ].filter(Boolean)
  );
  return `
      <section class="carte" aria-labelledby="en-bref">
        <h2 id="en-bref" style="margin-top: 0">At a glance</h2>
        <dl class="faits">
          <dt>Publisher</dt>
          <dd>${echappe(compte)}, also known as GuiiuG</dd>
          <dt>Apps</dt>
          <dd>${applications}</dd>
          <dt>Code</dt>
          <dd>public on <a href="https://github.com/${compte}">GitHub</a>, under the MIT license</dd>
          <dt>Price</dt>
          <dd>free, with no ads or in-app purchases</dd>
          <dt>Audience measurement</dt>
          <dd>PostHog, only with your consent${f.retraitPartout ? ', withdrawn in one click' : ''}</dd>
          <dt>Errors</dt>
          <dd>Sentry, from the moment the app opens, in ${f.nb(f.releve.sentry)} apps</dd>
          <dt>Pages served by</dt>
          <dd>GitHub Pages</dd>
          <dt>Contact</dt>
          <dd>each app’s <a href="#contact">GitHub issues</a></dd>
        </dl>
      </section>

      <h2>Who publishes these apps</h2>
      <p>All the apps in the catalogue are published under the name <strong>${echappe(compte)}</strong>, who also signs as <strong>GuiiuG</strong>, from a single GitHub account: <a href="https://github.com/${compte}">github.com/${compte}</a>. The code of each one is public there, with its history and issues.</p>

      <h2>Why these apps</h2>
      <p>Each one meets a specific need: timing contractions, working out a weighted grade average, keeping score in a game of Mölkky, doing a club’s accounts, splitting expenses with friends and family… The idea is the same everywhere: an app that opens from a link, in the browser, and that you can add to your home screen if you like, without going through an app store.</p>
      <p>They share a common technical base, <a href="https://github.com/${compte}/dev-pwa-config">dev-pwa-config</a>, which is public too: shared configuration, components and checks, so that one fix benefits them all.</p>

      <h2>Free, open source, no ads</h2>
      <p>The apps are free: no subscription, no in-app purchase, no ads. Their code is published under the MIT license: anyone can read it, reuse it and suggest a fix. To support the project, the <a href="${echappe(f.sponsorUrl)}">“Buy me a coffee”</a> link at the bottom of the catalogue leads to Buy Me a Coffee.</p>

      <h2 id="donnees">Your data, by type of app</h2>
      <p>What an app does with your data depends on where it stores it. Everything below was checked on ${f.date}, in the apps’ code and on their published sites.</p>
      <p id="meme-adresse">The web apps in the family are all served from the same address, <code>${f.hote}</code>: to the browser, they are a single site. Clearing that site’s data therefore clears the data of <strong>every</strong> app in the family, including settings, entries and sign-ins, not just that of the app you had in mind.</p>
${sections(f).join('\n')}${
    svc.length
      ? `

      <h3>External services called by some apps</h3>
      <ul>
        ${svc.join('\n        ')}
      </ul>`
      : ''
  }

      <h3>Audience measurement: PostHog, only if you accept it</h3>
      <p>${f.parmiLeWeb(f.releve.posthog)} show a consent banner: until you choose to accept, nothing is loaded or sent. If you accept, <a href="https://posthog.com/">PostHog</a>, on its European servers, receives page views and a few usage events (a game started, an export…)${aussi(
        ['miss-contraction'],
        ', and, for Miss Contraction, page speed measurements'
      )}, without cookies: its identifier stays in the browser’s storage. No session recording, no automatic click capture. ${mesure(f)}</p>

      <h3>Error reporting: Sentry, from the moment the app opens</h3>
      <p>${f.parmiLeWeb(f.releve.sentry)} start <a href="https://sentry.io/">Sentry</a> when they open, without prior consent, on its servers located in Germany. When an error occurs, Sentry receives a technical report: the message and call stack, the page, the browser, and the trail of recent actions (clicks, navigation, network requests with their address, console messages); like any request, it carries the browser’s IP address.${aussi(
        f.releve.sessionsSentry,
        ` ${noms(f.releve.sessionsSentry)} also send it, each time they open, an error-free session signal used to measure their stability.`
      )} No session recording, no performance monitoring.</p>
      <p>The catalogue itself, these pages included, has neither audience measurement nor error reporting.</p>

      <h3>Page hosting</h3>
      <p>The catalogue and the web apps are served by GitHub Pages. As <a href="https://docs.github.com/en/pages/getting-started-with-github-pages/about-github-pages#data-collection">GitHub documents</a>, each visitor’s IP address is logged and stored there for security purposes.</p>

      <h2 id="contact">Contact</h2>
      <p>A question, a bug, an idea: open an issue on the GitHub repository of the app concerned. For the catalogue itself, use the <a href="https://github.com/${compte}/${f.depotHub}/issues">${echappe(f.depotHub)}</a> repository.</p>
      <ul class="colonnes">
${f.contacts}
      </ul>`;
}
