/*
 * Short explanations of Finnish grammar categories, shown in the side panel
 * when a grammar term in the popup is clicked. The explanations are written
 * for this extension; each topic links to the matching lesson on
 * uusikielemme.fi for the full explanation.
 */
(function (root) {
  'use strict';
  const U = 'https://uusikielemme.fi/';
  const G = U + 'finnish-grammar/';
  const CASES = G + 'finnish-cases/';
  const VERBS = G + 'verbs/';
  const ex = (pairs) => `<h4>Examples</h4><ul class="fp-exl">${pairs.map(([f, e]) => `<li><b>${f}</b> — ${e}</li>`).join('')}</ul>`;
  const uses = (items) => `<h4>Used for</h4><ul>${items.map((i) => `<li>${i}</li>`).join('')}</ul>`;
  const form = (html) => `<h4>How it's formed</h4><p>${html}</p>`;

  const TOPICS = {
    // ----------------------------------------------------------- cases
    nominative: {
      title: 'Nominative', fi: 'nominatiivi', url: CASES + 'grammatical-cases/the-t-plural-t-monikko-plural-nominative',
      html: '<p>The basic form of a noun: the form you find in the dictionary.</p>'
        + form('Singular has no ending (<i>talo</i>); plural adds <b>-t</b> (<i>talot</i>).')
        + uses(['the subject of a sentence: <i>Talo on iso.</i>', 'the complement of <i>olla</i> for countable things: <i>Hän on opettaja.</i>',
          'the object in commands, passive and necessity sentences: <i>Osta auto!</i>', 'a plural "total" object: <i>Ostin kirjat</i> (I bought the books)'])
        + ex([['kissa nukkuu', 'the cat is sleeping'], ['kissat nukkuvat', 'the cats are sleeping']]),
    },
    genitive: {
      title: 'Genitive', fi: 'genetiivi', url: CASES + 'grammatical-cases/the-genitive-case-genetiivi',
      html: '<p>Roughly English <i>of</i> or <i>’s</i>: it shows that something belongs to or relates to something else.</p>'
        + form('Singular <b>-n</b> (<i>talon</i>). Plural endings vary: <b>-en, -den, -tten, -jen, -iden</b> (<i>talojen, huoneiden, ihmisten</i>).')
        + uses(['possession: <i>Pekan auto</i> (Pekka’s car)', 'with postpositions: <i>talon edessä</i> (in front of the house)',
          'the person in <i>täytyy / pitää</i> sentences: <i>Minun täytyy mennä.</i>',
          'a completed ("total") object in the singular: <i>Luin kirjan</i> (I read the book)', 'the first part of many compounds: <i>kirkonkello</i>'])
        + ex([['äidin kissa', 'mother’s cat'], ['pöydän alla', 'under the table'], ['Suomen pääkaupunki', 'the capital of Finland']])
        + `<p class="fp-more">Plural: <span class="fp-link" data-act="open-url" data-url="${CASES}grammatical-cases/the-genitive-plural-monikon-genetiivi">the plural genitive</span></p>`,
    },
    accusative: {
      title: 'Accusative', fi: 'akkusatiivi', url: CASES + 'grammatical-cases/the-accusative-case-akkusatiivi',
      html: '<p>The case of a <b>total object</b>: one that is affected as a whole, or an action that gets finished.</p>'
        + form('It has no ending of its own for nouns: it looks like the genitive in the singular (<i>Luin kirjan</i>) and like the nominative in the plural (<i>Luin kirjat</i>), or in commands / passive (<i>Lue kirja!</i>). Personal pronouns have a real <b>-t</b> accusative: <i>minut, sinut, hänet, meidät, teidät, heidät, kenet</i>.')
        + uses(['finished actions: <i>Söin omenan</i> (I ate the (whole) apple) vs. partitive <i>Söin omenaa</i> (I was eating / ate some of the apple)'])
        + ex([['Näin hänet.', 'I saw him/her.'], ['Ostin auton.', 'I bought the car.'], ['Avaa ikkuna!', 'Open the window!']]),
    },
    partitive: {
      title: 'Partitive', fi: 'partitiivi', url: CASES + 'grammatical-cases/the-partitive-case-partitiivi',
      html: '<p>The case of <b>incompleteness</b>: part of something, an unknown amount, or an action that is not finished. It is one of the most common cases.</p>'
        + form('<b>-a/-ä</b> (<i>taloa</i>), <b>-ta/-tä</b> (<i>maata, huonetta</i>), <b>-tta/-ttä</b>. Plural: <b>-ja/-jä, -ita/-itä</b> (<i>taloja, huoneita</i>).')
        + uses(['an indefinite amount or uncountable stuff: <i>Juon kahvia.</i> <i>Ostin omenoita.</i>', 'after numbers (2 and up), in the singular: <i>kaksi taloa</i>',
          'objects in negative sentences: <i>En näe taloa.</i>', 'ongoing or unfinished actions: <i>Luen kirjaa</i> (I’m reading a book)',
          '“partitive verbs” such as <i>rakastaa, odottaa, auttaa, ajatella</i>', 'with some pre/postpositions: <i>ilman sokeria, ennen joulua</i>',
          'comparisons: <i>häntä vanhempi</i> (older than him/her)'])
        + ex([['lasi vettä', 'a glass of water'], ['Rakastan sinua.', 'I love you.'], ['Ei ole aikaa.', 'There’s no time.']])
        + `<p class="fp-more">Plural: <span class="fp-link" data-act="open-url" data-url="${CASES}grammatical-cases/the-partitive-plural-monikon-partitiivi">the plural partitive</span></p>`,
    },
    inessive: {
      title: 'Inessive', fi: 'inessiivi', url: CASES + 'location-cases/the-inessive-case-missa',
      html: '<p>The “in, inside” case. It answers <i>missä?</i> (where?).</p>' + form('<b>-ssa/-ssä</b> (<i>talossa, metsässä</i>); plural <b>-issa/-issä</b> (<i>taloissa</i>).')
        + uses(['being inside something: <i>talossa</i>', 'most towns and countries: <i>Helsingissä, Suomessa</i>',
          'months and time spans: <i>tammikuussa</i> (in January), <i>kahdessa tunnissa</i> (in/within two hours)',
          'being good at something: <i>Olen hyvä laulamisessa.</i>', 'things you wear or have on a body part: <i>hattu päässä</i>'])
        + ex([['Asun Tampereella, mutta työskentelen Helsingissä.', 'I live in Tampere but work in Helsinki.'], ['Kirja on laukussa.', 'The book is in the bag.']]),
    },
    elative: {
      title: 'Elative', fi: 'elatiivi', url: CASES + 'location-cases/the-elative-case-mista-finnish-grammar',
      html: '<p>The “out of, from inside” case. It answers <i>mistä?</i> (from where? / about what?).</p>' + form('<b>-sta/-stä</b> (<i>talosta</i>); plural <b>-ista/-istä</b>.')
        + uses(['moving out of something: <i>Tulen kaupasta.</i>', 'origin: <i>Olen kotoisin Suomesta.</i>', 'material: <i>puusta tehty</i> (made of wood)',
          'topic, “about”: <i>Puhumme elokuvasta.</i>', 'liking with <i>pitää</i>: <i>Pidän kahvista.</i>', 'thanks / reason: <i>Kiitos lahjasta!</i>'])
        + ex([['Otin kirjan laukusta.', 'I took the book out of the bag.'], ['Mistä sinä pidät?', 'What do you like?']]),
    },
    illative: {
      title: 'Illative', fi: 'illatiivi', url: CASES + 'location-cases/the-illative-case-mihin',
      html: '<p>The “into” case. It answers <i>mihin?</i> (where to?).</p>'
        + form('Repeat the final vowel + <b>n</b> (<i>talo → taloon, kauppa → kauppaan</i>); <b>-hVn</b> after one-syllable words with a long vowel (<i>maahan, työhön</i>); <b>-seen</b> after a long vowel (<i>huoneeseen</i>). Plural <b>-ihin, -iin, -isiin</b>.')
        + uses(['moving into: <i>Menen kauppaan.</i>', 'going to towns and countries that take the inessive: <i>Helsinkiin, Suomeen</i>',
          'many verbs of joining, ending up and believing: <i>osallistua kurssiin, rakastua häneen, uskoa johonkin</i>',
          '“going to do” with the 3rd infinitive: <i>Menen syömään.</i>', 'negative time spans: <i>En ole nähnyt häntä vuoteen</i> (in a year)'])
        + ex([['Laita maito jääkaappiin.', 'Put the milk in the fridge.'], ['Muutin Suomeen.', 'I moved to Finland.']])
        + `<p class="fp-more">Plural: <span class="fp-link" data-act="open-url" data-url="${CASES}location-cases/plural-illative-suomalaisiin-ihmisiin">the plural illative</span></p>`,
    },
    adessive: {
      title: 'Adessive', fi: 'adessiivi', url: CASES + 'location-cases/the-adessive-case-milla',
      html: '<p>The “on, at” case. It answers <i>millä?</i> (on what? with what?) and <i>kenellä?</i> (who has?).</p>' + form('<b>-lla/-llä</b> (<i>pöydällä</i>); plural <b>-illa/-illä</b>.')
        + uses(['on a surface: <i>pöydällä</i>', 'at open or public places, and some towns: <i>torilla, asemalla, Tampereella</i>',
          '<b>having</b> something: <i>Minulla on auto.</i> (I have a car)', 'means and instruments: <i>bussilla</i> (by bus), <i>kynällä</i> (with a pen)',
          'times of day and seasons: <i>aamulla, kesällä, viikolla</i>', 'manner: <i>tällä tavalla</i> (this way)'])
        + ex([['Avaimet ovat pöydällä.', 'The keys are on the table.'], ['Onko sinulla nälkä?', 'Are you hungry?']]),
    },
    ablative: {
      title: 'Ablative', fi: 'ablatiivi', url: CASES + 'location-cases/the-ablative-case-milta',
      html: '<p>The “off, from (a surface or person)” case. It answers <i>miltä?</i> and <i>keneltä?</i></p>' + form('<b>-lta/-ltä</b> (<i>pöydältä</i>); plural <b>-ilta/-iltä</b>.')
        + uses(['off a surface: <i>Otin kirjan pöydältä.</i>', 'from places that take the adessive: <i>asemalta, Tampereelta</i>',
          'from a person: <i>Sain kirjeen äidiltä. Kysy opettajalta!</i>', 'how something seems: <i>Näytät väsyneeltä. Tämä maistuu hyvältä.</i>',
          'clock times: <i>kello kolmelta</i> (at three o’clock)'])
        + ex([['Se kuulostaa hyvältä.', 'That sounds good.'], ['Lainasin rahaa veljeltäni.', 'I borrowed money from my brother.']]),
    },
    allative: {
      title: 'Allative', fi: 'allatiivi', url: CASES + 'location-cases/the-allative-case-mille-mihin',
      html: '<p>The “onto, to (a person)” case. It answers <i>mille?</i> and <i>kenelle?</i></p>' + form('<b>-lle</b> (<i>pöydälle</i>); plural <b>-ille</b>.')
        + uses(['onto a surface: <i>Laita se pöydälle.</i>', 'to places that take the adessive: <i>asemalle, torille</i>',
          'to or for a person (recipient): <i>Annoin kirjan sinulle. Soitan äidille.</i>', 'feelings towards someone: <i>Olen vihainen sinulle.</i>'])
        + ex([['Kerro minulle!', 'Tell me!'], ['Menen ulos kävelylle.', 'I’m going out for a walk.']]),
    },
    essive: {
      title: 'Essive', fi: 'essiivi', url: CASES + 'grammatical-cases/the-essive-case-na-essiivi',
      html: '<p>The “as, in the role or state of” case. It answers <i>minä?</i> (as what?) and <i>milloin?</i> (when?) for days.</p>'
        + form('<b>-na/-nä</b> (<i>opettajana, lapsena</i>); plural <b>-ina/-inä</b>.')
        + uses(['a role or job: <i>Työskentelen opettajana.</i> (I work as a teacher)', 'a temporary state: <i>Hän oli lapsena ujo.</i> (As a child he/she was shy)',
          'days, holidays and other points of time: <i>maanantaina</i> (on Monday), <i>jouluna</i> (at Christmas), <i>tänä vuonna</i> (this year)',
          'regarding something as something: <i>Pidän sitä hyvänä ideana.</i>', 'some fixed place words: <i>kotona</i> (at home), <i>ulkona</i> (outside)'])
        + ex([['Nähdään perjantaina!', 'See you on Friday!'], ['Hän on töissä lääkärinä.', 'He/she works as a doctor.']]),
    },
    translative: {
      title: 'Translative', fi: 'translatiivi', url: CASES + 'grammatical-cases/the-translative-case-ksi-translatiivi',
      html: '<p>The “into a state, becoming” case. It answers <i>miksi?</i> (into what?).</p>' + form('<b>-ksi</b> (<i>iloiseksi</i>); before a possessive suffix it becomes <b>-kse-</b> (<i>iloisekseni</i>). Plural <b>-iksi</b>.')
        + uses(['change of state: <i>Vesi muuttuu jääksi. Hän tuli iloiseksi.</i>', 'studying or training to become: <i>Opiskelen lääkäriksi.</i>',
          'languages, “in Finnish”: <i>Mitä tämä on suomeksi?</i>', 'a deadline or occasion: <i>Tulen kotiin jouluksi.</i> (for Christmas)'])
        + ex([['Valo vaihtui vihreäksi.', 'The light turned green.'], ['Sano se englanniksi.', 'Say it in English.']]),
    },
    abessive: {
      title: 'Abessive', fi: 'abessiivi', url: CASES + 'grammatical-cases/the-abessive-case-tta-tta-abessiivi',
      html: '<p>The “without” case. It’s rare today: mostly found in set phrases and in the <i>-matta</i> verb form. In everyday Finnish you use <i>ilman</i> + partitive.</p>'
        + form('<b>-tta/-ttä</b> (<i>rahatta</i>).')
        + uses(['set expressions: <i>rahatta</i> (without money), <i>syyttä</i> (for no reason), <i>luvatta</i> (without permission)',
          'the 3rd infinitive “without doing”: <i>Hän lähti sanomatta mitään.</i>'])
        + ex([['ilman rahaa = rahatta', 'without money'], ['kysymättä', 'without asking']]),
    },
    comitative: {
      title: 'Comitative', fi: 'komitatiivi', url: CASES + 'grammatical-cases/the-comitative-case-komitatiivi',
      html: '<p>The “together with (one’s own)” case. It’s literary; in speech you’d use <i>kanssa</i>.</p>'
        + form('<b>-ine-</b>, always in plural form and usually with a possessive suffix: <i>lapsineen</i> (with his/her children). Adjectives agree without the suffix: <i>suurine taloineen</i>.')
        + uses(['bringing something or someone along: <i>Hän saapui vaimoineen.</i>', 'set phrases: <i>kaikkine ongelmineen</i> (with all its problems)'])
        + ex([['perheineen', 'with his/her family'], ['Hän muutti tavaroineen Ouluun.', 'He/she moved to Oulu with all his/her things.']]),
    },
    instructive: {
      title: 'Instructive', fi: 'instruktiivi', url: CASES + 'grammatical-cases/instructive-instruktiivi-nain-sen-omin-silmin',
      html: '<p>The “by means of, in the manner of” case. It survives only in fixed expressions and the 2nd infinitive.</p>'
        + form('<b>-n</b>, nearly always in the plural <b>-in</b> (<i>omin silmin</i>).')
        + uses(['set phrases: <i>omin silmin</i> (with one’s own eyes), <i>paljain jaloin</i> (barefoot), <i>käsin</i> (by hand), <i>jalan</i> (on foot)',
          'adverbs: <i>näin, noin, niin</i> (like this/that), <i>harvoin</i> (rarely)', 'the 2nd infinitive: <i>Hän tuli laulaen.</i> (He/she came singing)'])
        + ex([['Näin sen omin silmin.', 'I saw it with my own eyes.'], ['Tehty käsin', 'Hand-made']]),
    },
    // ----------------------------------------------------------- number
    singular: {
      title: 'Singular', fi: 'yksikkö', url: U + 'inflection-of-nouns-finnish-grammar',
      html: '<p>One of something. Every Finnish case exists in the singular and the plural.</p>'
        + '<p>Note: after numbers Finnish uses the <b>singular</b> partitive, not the plural: <i>kaksi taloa</i> (two houses).</p>'
        + ex([['talo / talossa', 'house / in the house'], ['kolme kissaa', 'three cats']]),
    },
    plural: {
      title: 'Plural', fi: 'monikko', url: CASES + 'the-plural-forms-in-finnish-examples',
      html: '<p>More than one. Finnish has two plural markers.</p>'
        + form('<b>-t</b> in the nominative (and the total-object form): <i>talot</i>. <b>-i-</b> (or <b>-j-</b> between vowels) before all other case endings: <i>taloissa, taloja, talojen</i>. The <i>-i-</i> often changes the stem vowel: <i>kala → kaloissa, kissa → kissoissa, koira → koirissa, käsi → käsissä</i>.')
        + uses(['several things: <i>Talot ovat punaisia.</i>', 'things that are plural by nature: <i>housut</i> (trousers), <i>häät</i> (a wedding), <i>sakset</i> (scissors)'])
        + ex([['kirjoissa', 'in the books'], ['ystävieni kanssa', 'with my friends']]),
    },
    possessive: {
      title: 'Possessive suffixes', fi: 'possessiivisuffiksit', url: G + 'possessive-suffixes-possessiivisuffiksit',
      html: '<p>Endings meaning <i>my, your, his/her, our, their</i>, added after any case ending.</p>'
        + '<table class="fp-tbl"><tr><td>(minun) talo<b>ni</b></td><td>my house</td></tr><tr><td>(sinun) talo<b>si</b></td><td>your house</td></tr>'
        + '<tr><td>hänen talo<b>nsa</b></td><td>his/her house</td></tr><tr><td>(meidän) talo<b>mme</b></td><td>our house</td></tr>'
        + '<tr><td>(teidän) talo<b>nne</b></td><td>your (pl.) house</td></tr><tr><td>heidän talo<b>nsa</b></td><td>their house</td></tr></table>'
        + '<p>After a case ending the 3rd person is often a long vowel + <b>n</b>: <i>talossaan</i> (in his/her house). The suffix swallows the genitive <i>-n</i> and the plural <i>-t</i>, so <i>taloni</i> can mean “my house”, “of my house” or “my houses”.</p>'
        + uses(['ownership: <i>Missä avaimeni ovat?</i>', 'with postpositions: <i>vieressäni</i> (next to me)', 'with infinitives: <i>lähtiessäni</i> (when I left)',
          '3rd person referring back to the subject: <i>Hän pesi autonsa</i> (his/her own car)'])
        + ex([['kädessäni', 'in my hand'], ['Mikä sinun nimesi on?', 'What is your name?']]),
    },
    // ----------------------------------------------------------- clitics
    'clitic-kin': {
      title: 'Clitics -kin / -kaan', fi: 'liitepartikkelit -kin, -kaan/-kään', url: G + 'syntax/liitepartikkelit/kin-kaan-liitepartikkeli-clitic-minakin-minakaan',
      html: '<p>Small endings meaning <i>also, too, even</i>. They attach to the word they emphasise.</p>'
        + uses(['<b>-kin</b> in positive sentences: <i>Minäkin tulen.</i> (I’m coming too.)', '<b>-kaan/-kään</b> in negative sentences: <i>Minäkään en tule.</i> (I’m not coming either.)',
          '<b>-kin</b> can also mean “as it turned out / indeed”: <i>Hän tulikin.</i> (He/she did come after all.)'])
        + ex([['Sekin on hyvä.', 'That’s good too.'], ['Ei kukaan tiennyt, eikä kukaan välittänytkään.', 'Nobody knew, and nobody cared either.']]),
    },
    'clitic-han': {
      title: 'Clitic -han / -hän', fi: 'liitepartikkeli -han/-hän', url: G + 'syntax/liitepartikkelit/han-han-liitepartikkeli-clitic-minahan-sanoin',
      html: '<p>A small ending that adds a tone: “as you know”, “after all”, surprise, or a soft request. It’s very common in speech.</p>'
        + uses(['reminding / shared knowledge: <i>Sinähän olet suomalainen.</i> (You’re Finnish, after all.)', 'surprise: <i>Sehän on hieno!</i> (Why, that’s great!)',
          'softening a command: <i>Tulehan tänne.</i> (Come here, will you.)', 'with <i>-ko</i>, “I wonder”: <i>Tuleekohan hän?</i>'])
        + ex([['Minähän sanoin!', 'I told you so!']]),
    },
    'clitic-pa': {
      title: 'Clitic -pa / -pä', fi: 'liitepartikkeli -pa/-pä', url: G + 'syntax/constructions/pa-pa-liitepartikkeli-clitic-onpa-vaikeaa',
      html: '<p>An emphatic ending: exclamations, contradiction or a friendly push.</p>'
        + uses(['exclamations: <i>Onpa kaunis päivä!</i> (What a beautiful day!)', 'contradicting: <i>Minäpä en tule.</i> (Well, I’m not coming.)',
          'encouraging commands: <i>Kokeilepa tätä.</i> (Do try this.)', 'wishes with <i>olisi</i>: <i>Olisipa kesä!</i> (If only it were summer!)'])
        + ex([['Onpa kylmä!', 'It’s so cold!']]),
    },
    'clitic-ko': {
      title: 'Question clitic -ko / -kö', fi: 'kysymysliite -ko/-kö', url: G + 'syntax/sentence-types/kysymyslause-making-questions-in-finnish-lausetyypit',
      html: '<p>Turns a sentence into a yes/no question. It attaches to the word being asked about, which moves to the start of the sentence.</p>'
        + uses(['yes/no questions: <i>Puhutko suomea?</i> (Do you speak Finnish?)', 'questioning one word: <i>Sinäkö sen teit?</i> (Was it <u>you</u> who did it?)',
          'indirect “whether”: <i>En tiedä, tuleeko hän.</i>', 'combined: <i>-kohan</i> (I wonder…), <i>-kos</i> (casual)'])
        + ex([['Onko tämä sinun?', 'Is this yours?'], ['Eikö hän tule?', 'Isn’t he/she coming?']]),
    },
    'clitic-s': {
      title: 'Clitic -s', fi: 'liitepartikkeli -s', url: G + 'syntax/sentence-types/kysymyslause-making-questions-in-finnish-lausetyypit',
      html: '<p>A colloquial softener, mostly after question words, <i>-ko</i> and commands. It makes the sentence sound casual and friendly.</p>'
        + ex([['Mitäs nyt?', 'So, what now?'], ['Otetaankos kahvia?', 'Shall we have some coffee?'], ['Tulkaas tänne.', 'Come over here, guys.']]),
    },
    // ----------------------------------------------------------- verbs
    person: {
      title: 'Personal endings', fi: 'persoonapäätteet', url: U + 'conjugation-of-verbs-finnish-grammar',
      html: '<p>Finnish verbs change according to who does the action. Because of this, <i>minä, sinä, me, te</i> are often dropped: <i>Puhun suomea.</i></p>'
        + '<table class="fp-tbl"><tr><td>minä puhu<b>n</b></td><td>I speak</td></tr><tr><td>sinä puhu<b>t</b></td><td>you speak</td></tr>'
        + '<tr><td>hän puhu<b>u</b></td><td>he/she speaks (the last vowel doubles; nothing is added after a long vowel: <i>saa, juo</i>)</td></tr>'
        + '<tr><td>me puhu<b>mme</b></td><td>we speak</td></tr><tr><td>te puhu<b>tte</b></td><td>you (pl./polite) speak</td></tr><tr><td>he puhu<b>vat</b></td><td>they speak</td></tr></table>'
        + '<p>In spoken Finnish, “we” usually uses the passive: <i>me puhutaan</i>.</p>',
    },
    present: {
      title: 'Present tense', fi: 'preesens', url: U + 'conjugation-of-verbs-finnish-grammar',
      html: '<p>The basic tense: the verb stem plus a personal ending, with no tense marker. Finnish has <b>no separate future tense</b>, so the present also covers the future.</p>'
        + uses(['now: <i>Luen kirjaa.</i>', 'habits: <i>Juon aina kahvia aamulla.</i>', 'the future: <i>Lähden huomenna.</i> (I’ll leave tomorrow.)'])
        + ex([['Mitä sinä teet?', 'What are you doing?'], ['Soitan sinulle illalla.', 'I’ll call you in the evening.']]),
    },
    indicative: {
      title: 'Indicative mood', fi: 'indikatiivi', url: U + 'conjugation-of-verbs-finnish-grammar',
      html: '<p>The “normal” mood for stating facts and asking questions. It contrasts with the conditional (<i>would</i>), the imperative (commands) and the potential (<i>probably</i>).</p>'
        + '<p>It has four tenses: present (<i>puhun</i>), imperfect (<i>puhuin</i>), perfect (<i>olen puhunut</i>) and pluperfect (<i>olin puhunut</i>).</p>',
    },
    past: {
      title: 'Past tense (imperfect)', fi: 'imperfekti', url: VERBS + 'verb-tenses-and-moods/the-imperfect-tense-past-tense-imperfekti',
      html: '<p>The simple past, for completed actions at a known time.</p>'
        + form('<b>-i-</b> between the stem and the personal ending: <i>puhu-i-n, puhu-i-t, puhu-i, puhu-i-mme, puhu-i-tte, puhu-i-vat</i>. The stem often changes: <i>tule → tuli</i>, <i>osta → osti</i>, <i>anta → antoi</i>, <i>saa → sai</i>, <i>juo → joi</i>. Verbs ending in <i>-ta/-tä</i> and <i>-ita</i> use <b>-si-</b>: <i>halusin, tarvitsin</i>. Negative: <i>en puhunut</i>.')
        + ex([['Eilen kävin kaupassa.', 'Yesterday I went to the shop.'], ['Hän tuli myöhään.', 'He/she came late.']]),
    },
    perfect: {
      title: 'Perfect tense', fi: 'perfekti', url: VERBS + 'verb-tenses-and-moods/the-perfect-tense-perfekti',
      html: '<p>“Have done”: something that has happened, when the time isn’t specified or the result still matters now.</p>'
        + form('Present of <i>olla</i> + the past participle <b>-nut/-nyt</b> (plural <b>-neet</b>): <i>olen puhunut, olemme puhuneet</i>. Passive: <i>on puhuttu</i>.')
        + uses(['experience: <i>Oletko käynyt Lapissa?</i> (Have you been to Lapland?)', 'still continuing: <i>Olen asunut täällä kaksi vuotta.</i>'])
        + ex([['En ole vielä syönyt.', 'I haven’t eaten yet.']]),
    },
    pluperfect: {
      title: 'Pluperfect tense', fi: 'pluskvamperfekti', url: VERBS + 'verb-tenses-and-moods/the-plusquamperfect-tense-pluskvamperfekti',
      html: '<p>“Had done”: an action that came before another past action.</p>' + form('Past of <i>olla</i> + the past participle <b>-nut/-nyt</b>: <i>olin puhunut</i>.')
        + ex([['Kun tulin kotiin, hän oli jo lähtenyt.', 'When I came home, he/she had already left.']]),
    },
    conditional: {
      title: 'Conditional mood', fi: 'konditionaali', url: VERBS + 'verb-tenses-and-moods/the-conditional-mood-konditionaali',
      html: '<p>“Would”: hypothetical situations, polite requests and wishes.</p>'
        + form('<b>-isi-</b> + personal ending: <i>puhuisin, puhuisit, puhuisi, puhuisimme, puhuisitte, puhuisivat</i>. A final <i>e</i>, <i>i</i> or short <i>a/ä</i> often drops before it (<i>tulisin, ostaisin</i>). Perfect: <i>olisin puhunut</i> (I would have spoken). Passive: <i>puhuttaisiin</i>.')
        + uses(['if-sentences: <i>Ostaisin talon, jos minulla olisi rahaa.</i>', 'politeness: <i>Voisitko auttaa? Haluaisin kahvia.</i>', 'wishes: <i>Olisipa kesä!</i>'])
        + ex([['Mitä sinä tekisit?', 'What would you do?']]),
    },
    imperative: {
      title: 'Imperative mood', fi: 'imperatiivi', url: VERBS + 'verb-tenses-and-moods/the-imperative-mood-imperatiivi-tule-mene-syo',
      html: '<p>Commands and requests.</p>'
        + '<table class="fp-tbl"><tr><td><i>Puhu! Tule!</i></td><td>2nd person sg.: the verb stem</td></tr><tr><td><i>Puhukaa! Tulkaa!</i></td><td>2nd person pl./polite: <b>-kaa/-kää</b></td></tr>'
        + '<tr><td><i>Älä puhu! Älkää puhuko!</i></td><td>negative</td></tr><tr><td><i>Tulkoon!</i></td><td>3rd person “let him/her come”: <b>-koon/-köön</b></td></tr>'
        + '<tr><td><i>Menkäämme!</i></td><td>1st pl. (formal). In speech: the passive <i>Mennään!</i> (Let’s go!)</td></tr></table>'
        + `<p class="fp-more">See also: <span class="fp-link" data-act="open-url" data-url="${VERBS}verb-tenses-and-moods/third-person-imperative-tulkoon-menkoot-mainittakoon">the 3rd person imperative</span></p>`,
    },
    potential: {
      title: 'Potential mood', fi: 'potentiaali', url: VERBS + 'verb-tenses-and-moods/the-potential-potentiaali-finnish-tenses',
      html: '<p>“Probably, likely”. It’s formal and written; in speech people say <i>varmaan</i> or <i>kai</i> instead.</p>'
        + form('<b>-ne-</b> + personal ending: <i>puhunen</i>. The <i>n</i> often assimilates: <i>tullee, mennee</i>. <i>Olla</i> is irregular: <i>lienee</i>.')
        + ex([['Hän tullee huomenna.', 'He/she will probably come tomorrow.'], ['Lienee totta.', 'It’s probably true.']]),
    },
    passive: {
      title: 'Passive', fi: 'passiivi', url: VERBS + 'verb-tenses-and-moods/the-passive-present-passive-passiivi',
      html: '<p>An impersonal form: someone does something, but we don’t say who. It doesn’t change for person.</p>'
        + form('Present <b>-taan/-tään</b> or <b>-aan/-ään</b> (<i>puhutaan, tehdään, mennään</i>); past <b>-ttiin/-tiin</b> (<i>puhuttiin</i>); negative <i>ei puhuta</i>; perfect <i>on puhuttu</i>.')
        + uses(['general statements: <i>Suomessa puhutaan suomea ja ruotsia.</i>', '“we” in spoken Finnish: <i>Me mennään kotiin.</i>', '“let’s”: <i>Mennään!</i>'])
        + ex([['Talo rakennettiin 1950.', 'The house was built in 1950.'], ['Täällä ei saa tupakoida.', 'Smoking isn’t allowed here.']])
        + `<p class="fp-more">Overview: <span class="fp-link" data-act="open-url" data-url="${VERBS}verb-tenses-and-moods/overview-of-the-passives">all passive forms</span></p>`,
    },
    negative: {
      title: 'Negative verb forms', fi: 'kieltomuodot', url: VERBS + 'verb-tenses-and-moods/making-verbs-negative-in-finnish-dont-havent-hadnt-shouldnt',
      html: '<p>Finnish negates with a <b>negative verb</b> that takes the personal ending, while the main verb loses it (the “connegative” form).</p>'
        + '<table class="fp-tbl"><tr><td>en, et, ei, emme, ette, eivät</td><td>+ <i>puhu</i> (present)</td></tr><tr><td>en puhunut, emme puhuneet</td><td>past</td></tr>'
        + '<tr><td>en ole puhunut</td><td>perfect</td></tr><tr><td>en puhuisi</td><td>conditional</td></tr><tr><td>älä puhu / älkää puhuko</td><td>imperative</td></tr><tr><td>ei puhuta</td><td>passive</td></tr></table>'
        + ex([['En tiedä.', 'I don’t know.'], ['Hän ei tullut.', 'He/she didn’t come.']]),
    },
    infinitive: {
      title: 'Infinitives', fi: 'infinitiivit', url: VERBS + 'infinitives/the-5-finnish-infinitives',
      html: '<p>Finnish has five infinitives: non-personal verb forms used like nouns or adverbs.</p><ul>'
        + '<li><b>1st</b> <i>puhua</i>: the dictionary form; long form <i>puhuakseni</i> “in order to”</li><li><b>2nd</b> <i>puhuessa, puhuen</i>: “while / by doing”</li>'
        + '<li><b>3rd</b> <i>puhumaan, puhumassa, puhumasta, puhumalla, puhumatta</i></li><li><b>4th</b> <i>puhuminen</i>: “speaking” as a noun</li><li><b>5th</b> <i>puhumaisillaan</i>: “about to”</li></ul>',
    },
    inf1: {
      title: '1st infinitive (basic form)', fi: 'perusmuoto, A-infinitiivi', url: VERBS + 'infinitives/the-5-finnish-infinitives',
      html: '<p>The dictionary form of a verb: <i>puhua, syödä, tulla, haluta</i>.</p>'
        + uses(['after another verb: <i>Haluan puhua.</i>', 'necessity: <i>Minun täytyy mennä.</i>', 'after some adjectives: <i>On helppo oppia.</i>'])
        + ex([['Osaatko uida?', 'Can you swim?']]),
    },
    inf1long: {
      title: 'Long 1st infinitive', fi: 'finaalirakenne', url: G + 'syntax/constructions/long-form-of-the-first-infinitive-finaalirakenne',
      html: '<p>“In order to”. It’s the basic form + <b>-kse-</b> + a possessive suffix.</p>'
        + ex([['Opiskelen suomea puhuakseni sitä.', 'I study Finnish in order to speak it.'], ['tietääkseni', 'as far as I know'], ['muistaakseni', 'if I remember correctly']]),
    },
    inf2: {
      title: '2nd infinitive', fi: 'E-infinitiivi', url: VERBS + 'infinitives/the-second-infinitive',
      html: '<p>Two forms built on <b>-e-</b>:</p>'
        + uses(['inessive <b>-essa/-essä</b> “while, when”: <i>Puhuessani hän kuunteli.</i> (While I spoke, he/she listened.) The doer is shown with a possessive suffix or a genitive.',
          'instructive <b>-en</b> “by / while doing” (manner): <i>Hän tuli laulaen.</i> (He/she came singing.)'])
        + ex([['kotiin tullessani', 'when I came home'], ['itkien', 'crying']])
        + `<p class="fp-more">See also: <span class="fp-link" data-act="open-url" data-url="${G}syntax/constructions/temporal-substitute-construction-temporaalinen-lauseenvastike">the temporal construction</span></p>`,
    },
    inf3: {
      title: '3rd infinitive', fi: 'MA-infinitiivi', url: VERBS + 'infinitives/the-third-infinitive-kolmas-infinitiivi',
      html: '<p>Built on <b>-ma-/-mä-</b> + a case ending.</p>'
        + '<table class="fp-tbl"><tr><td><i>syömään</i></td><td>illative: going to do (<i>Menen syömään</i>)</td></tr>'
        + '<tr><td><i>syömässä</i></td><td>inessive: being at / in the middle of doing (<i>Olen syömässä</i>)</td></tr>'
        + '<tr><td><i>syömästä</i></td><td>elative: coming from doing (<i>Tulen syömästä</i>)</td></tr>'
        + '<tr><td><i>syömällä</i></td><td>adessive: by doing (<i>Opin puhumalla</i>)</td></tr>'
        + '<tr><td><i>syömättä</i></td><td>abessive: without doing (<i>lähti syömättä</i>)</td></tr></table>'
        + `<p class="fp-more">Which verbs take it: <span class="fp-link" data-act="open-url" data-url="${G}syntax/rections/third-infinitive-rections-kolmas-infinitiivi">3rd infinitive rections</span></p>`,
    },
    inf4: {
      title: '4th infinitive (-minen)', fi: 'minen-johdos', url: VERBS + 'infinitives/the-fourth-infinitive-minen-neljas-infinitiivi',
      html: '<p>Turns a verb into a noun: “the act of doing”, like English <i>-ing</i> nouns. It inflects like a noun ending in <i>-nen</i> (<i>puhumisen, puhumista</i>).</p>'
        + ex([['Uiminen on hauskaa.', 'Swimming is fun.'], ['Lopeta valittaminen!', 'Stop complaining!']]),
    },
    inf5: {
      title: '5th infinitive', fi: 'maisillaan', url: VERBS + 'infinitives/the-5-finnish-infinitives',
      html: '<p>“About to (but didn’t)”. It’s rare: <b>-maisilla-</b> + a possessive suffix.</p>' + ex([['Olin nukahtamaisillani.', 'I was about to fall asleep.']]),
    },
    participle: {
      title: 'Participles', fi: 'partisiipit', url: VERBS + 'participles/the-5-finnish-participles-overview',
      html: '<p>Verb forms that work like adjectives.</p><ul>'
        + '<li><b>-va/-vä</b> present active: <i>puhuva</i> (speaking)</li><li><b>-tava/-tävä</b> present passive: <i>puhuttava</i> (to be spoken)</li>'
        + '<li><b>-nut/-nyt</b> past active: <i>puhunut</i> (having spoken)</li><li><b>-tu/-ty</b> past passive: <i>puhuttu</i> (spoken)</li>'
        + '<li><b>-ma/-mä</b> agent: <i>äidin puhuma</i> (spoken by mother)</li><li><b>-maton/-mätön</b> negative: <i>puhumaton</i> (unspoken)</li></ul>',
    },
    'part-va': {
      title: 'Present active participle (-va)', fi: 'VA-partisiippi', url: VERBS + 'participles/the-active-present-participle-va-partisiippi',
      html: '<p>“-ing, that does / will do”.</p>' + form('<b>-va/-vä</b> on the 3rd person plural stem: <i>puhuvat → puhuva</i>.')
        + uses(['as an adjective: <i>lukeva lapsi</i> (a reading child), <i>tuleva viikko</i> (the coming week)', 'reported speech with <i>että</i>-meaning: <i>Hän sanoi tulevansa.</i> (He/she said he/she will come.)'])
        + ex([['juokseva vesi', 'running water']]),
    },
    'part-tava': {
      title: 'Present passive participle (-tava)', fi: 'TAVA-partisiippi', url: VERBS + 'participles/the-passive-present-participle-tehtava-luettava-sanottava',
      html: '<p>“To be done, that is done, -able”.</p>' + form('<b>-tava/-tävä</b> on the passive stem: <i>luetaan → luettava</i>.')
        + uses(['“to be done”: <i>Minulla on paljon tehtävää.</i> (I have a lot to do.)', 'necessity: <i>Sinun on mentävä.</i> (You must go.)', 'as an adjective: <i>syötävä sieni</i> (an edible mushroom)'])
        + ex([['juotavaa', 'something to drink']])
        + `<p class="fp-more">See also: <span class="fp-link" data-act="open-url" data-url="${G}syntax/constructions/expressing-necessity-with-a-participle-on-mentava-on-odotettava">necessity with -tava</span></p>`,
    },
    'part-nut': {
      title: 'Past active participle (-nut)', fi: 'NUT-partisiippi', url: VERBS + 'participles/the-active-past-participle-nut-partisiippi',
      html: '<p>“Having done”.</p>' + form('<b>-nut/-nyt</b>, plural <b>-neet</b>; it assimilates after <i>l, r, s</i>: <i>tullut, purrut, noussut</i>.')
        + uses(['the perfect tenses: <i>olen puhunut</i>', 'the negative past: <i>en puhunut</i>', 'as an adjective: <i>väsynyt</i> (tired), <i>kuollut</i> (dead)', 'reported past: <i>Hän sanoi tulleensa.</i>'])
        + ex([['Oletko syönyt?', 'Have you eaten?']]),
    },
    'part-tu': {
      title: 'Past passive participle (-tu)', fi: 'TU-partisiippi', url: VERBS + 'participles/the-passive-past-participle-tu-partisiippi',
      html: '<p>“Done, -ed”.</p>' + form('<b>-tu/-ty</b> or <b>-ttu/-tty</b>: <i>puhuttu, tehty, luettu</i>.')
        + uses(['the passive perfect: <i>Kirja on luettu.</i> (The book has been read.)', 'as an adjective: <i>keitetty kahvi</i> (brewed coffee), <i>avattu ovi</i>'])
        + ex([['Talo on myyty.', 'The house has been sold.']]),
    },
    'part-agent': {
      title: 'Agent participle (-ma)', fi: 'agenttipartisiippi', url: VERBS + 'participles/agent-participle-agenttipartisiippi',
      html: '<p>“Done by (someone)”. The doer is in the genitive or shown with a possessive suffix.</p>' + form('<b>-ma/-mä</b>: <i>äidin leipomat pullat</i>.')
        + ex([['äidin leipomat pullat', 'buns baked by mother'], ['sinun kirjoittamasi kirja', 'the book written by you']]),
    },
    'part-maton': {
      title: 'Negative participle (-maton)', fi: 'MATON-partisiippi', url: VERBS + 'participles/the-5-finnish-participles-overview',
      html: '<p>“Un-, not done, without”.</p>' + form('<b>-maton/-mätön</b> (stem <i>-mattoma-</i>): <i>syömätön, tuntematon</i>.')
        + ex([['tuntematon sotilas', 'the unknown soldier'], ['liikkumaton', 'motionless'], ['lukematon kirja', 'an unread book']]),
    },
    comparative: {
      title: 'Comparative', fi: 'komparatiivi', url: G + 'syntax/constructions/finnish-comparative-of-adjectives',
      html: '<p>“-er, more”.</p>' + form('<b>-mpi</b> (inflected stem <i>-mma-/-mpa-</i>): <i>iso → isompi, isommassa</i>. Irregular: <i>hyvä → parempi</i>.')
        + uses(['“than” with <i>kuin</i>: <i>Hän on vanhempi kuin minä</i>, or with the partitive: <i>Hän on minua vanhempi</i>.'])
        + ex([['halvempi', 'cheaper'], ['entistä parempi', 'better than before']]),
    },
    superlative: {
      title: 'Superlative', fi: 'superlatiivi', url: CASES + 'interesting-inflection/finnish-superlative-of-adjectives-superlatiivi',
      html: '<p>“-est, most”.</p>' + form('<b>-in</b> (inflected stem <i>-imma-/-impa-</i>): <i>iso → isoin, isoimmassa</i>. Irregular: <i>hyvä → paras</i>.')
        + ex([['kaunein kaupunki', 'the most beautiful city'], ['paras ystäväni', 'my best friend']]),
    },
    compound: {
      title: 'Compound words', fi: 'yhdyssanat', url: U + 'derivation-of-words-finnish-grammar',
      html: '<p>Finnish writes compounds as one word. The <b>last part</b> is the main word and takes all the endings; earlier parts describe it.</p>'
        + uses(['first part in the basic form: <i>kirja + hylly → kirjahylly</i>', 'first part in the genitive: <i>kirkon + kello → kirkonkello</i>',
          'a special compounding stem: <i>ihminen → ihmis-oikeus</i>, <i>suuri → suur-kaupunki</i>'])
        + ex([['rautatieasemalla', 'rautatie + asema, in the adessive: at the railway station']]),
    },
    spoken: {
      title: 'Spoken Finnish', fi: 'puhekieli', url: U + 'spoken-language/typical-features-of-finnish-spoken-language-puhekieli',
      html: '<p>Everyday Finnish is spoken (and texted) quite differently from the written standard, <i>yleiskieli</i>. '
        + 'Sanakaveri recognises the common spoken forms and shows the standard word they stand for.</p>'
        + '<h4>Typical changes</h4><ul>'
        + '<li>short pronouns: <i>mä, sä, mun, mulla, sulle, tää, toi, noi</i> = <i>minä, sinä, minun, minulla, sinulle, tämä, tuo, nuo</i></li>'
        + '<li>verb forms: <i>oon, tuun, meen, nään</i> = <i>olen, tulen, menen, näen</i>; <i>me mennään</i> for <i>me menemme</i></li>'
        + '<li>long vowel for two vowels: <i>isoo, kauheen, hyvii</i> = <i>isoa, kauhean, hyviä</i></li>'
        + '<li><i>-nen</i> for <i>-inen</i>: <i>punanen, suomalasta</i> = <i>punainen, suomalaista</i></li>'
        + '<li>dropped endings: <i>talos, kaupast, autol, kavereit, mennää, ollu</i> = <i>talossa, kaupasta, autolla, kavereita, mennään, ollut</i></li>'
        + '<li>missing <i>d</i>: <i>meijän, tiiän, tehä</i> = <i>meidän, tiedän, tehdä</i>; <i>tt</i> for <i>ts</i>: <i>kattoo, mettä</i></li>'
        + '<li>short clitics: <i>onks, tuuksä, mullaki</i> = <i>onko, tuletko sinä, minullakin</i></li>'
        + '<li>numbers: <i>yks, kaks, viis, kuus, seittemän, kakskyt</i></li></ul>'
        + ex([['Mä nään sut huomenna.', 'Minä näen sinut huomenna. (I’ll see you tomorrow.)'], ['Onks sulla rahaa?', 'Onko sinulla rahaa?'], ['Tiiäks sä missä se asuu?', 'Tiedätkö sinä, missä hän asuu?']])
        + `<p class="fp-more">Pronouns: <span class="fp-link" data-act="open-url" data-url="${G}ma-maa-mie-pronouns-in-spoken-language/">mä, mää, mie</span></p>`,
    },
  };

  // ------------------------------------------------------------------ matching
  // Phrases that can appear in inflection reasons and tags -> topic id.
  const perms = (words) => {
    if (words.length <= 1) return [words];
    const out = [];
    words.forEach((w, i) => perms(words.filter((_, j) => j !== i)).forEach((p) => out.push([w, ...p])));
    return out;
  };
  const anyOrder = (...words) => perms(words).map((p) => p.join(' ')).join('|');

  const PHRASES = [
    ['question clitic -k[oö]', 'clitic-ko'], ['clitic -kin', 'clitic-kin'], ['clitic -k[aä]{2}n', 'clitic-kin'], ['clitic -h[aä]n', 'clitic-han'],
    ['clitic -p[aä]', 'clitic-pa'], ['clitic -s', 'clitic-s'],
    ['(?:1st|2nd|3rd|first|second|third) person (?:sg\\.|pl\\.|singular|plural)? ?possessive', 'possessive'], ['(?:singular |plural )?possessive', 'possessive'],
    ['(?:1st|first) infinitive long|infinitive i long|long (?:1st|first) infinitive', 'inf1long'],
    ['(?:2nd|second) infinitive(?: inessive| instructive)?|infinitive ii', 'inf2'],
    ['(?:3rd|third) infinitive(?: illative| inessive| elative| adessive| abessive| instructive)?|infinitive iii', 'inf3'],
    ['(?:4th|fourth) infinitive(?: \\/ action noun)?|infinitive iv|action noun', 'inf4'],
    ['(?:5th|fifth) infinitive|infinitive v', 'inf5'],
    ['(?:1st|first) infinitive|infinitive i', 'inf1'],
    [anyOrder('present', 'active', 'participle'), 'part-va'], [anyOrder('present', 'passive', 'participle'), 'part-tava'],
    [anyOrder('past', 'active', 'participle') + '|' + anyOrder('active', 'participle'), 'part-nut'],
    [anyOrder('past', 'passive', 'participle') + '|' + anyOrder('passive', 'participle'), 'part-tu'],
    ['agent participle', 'part-agent'], ['negative participle', 'part-maton'], ['participle', 'participle'], ['infinitive', 'infinitive'],
    ['(?:1st|2nd|3rd|first|second|third) person(?: sg\\.| pl\\.)?', 'person'],
    ['nominative', 'nominative'], ['genitive', 'genitive'], ['accusative', 'accusative'], ['partitive', 'partitive'],
    ['inessive', 'inessive'], ['elative', 'elative'], ['illative', 'illative'], ['adessive', 'adessive'], ['ablative', 'ablative'],
    ['allative', 'allative'], ['essive', 'essive'], ['translative', 'translative'], ['abessive', 'abessive'], ['comitative', 'comitative'],
    ['instructive', 'instructive'], ['singular', 'singular'], ['plural', 'plural'],
    ['pluperfect', 'pluperfect'], ['perfect', 'perfect'], ['present', 'present'], ['past', 'past'], ['imperfect', 'past'],
    ['indicative', 'indicative'], ['conditional', 'conditional'], ['imperative', 'imperative'], ['potential', 'potential'],
    ['passive', 'passive'], ['impersonal', 'passive'], ['connegative', 'negative'], ['negative', 'negative'],
    ['comparative', 'comparative'], ['superlative', 'superlative'], ['compounding form', 'compound'],
    ['spoken Finnish', 'spoken'], ['colloquial', 'spoken'],
  ];
  const RE = new RegExp(PHRASES.map(([p]) => `(?<![\\p{L}-])(${p})(?![\\p{L}])`).join('|'), 'giu');

  const escHtml = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

  /** Escape `text` and wrap every grammar term in a clickable span. */
  function linkify(text) {
    text = String(text == null ? '' : text);
    let out = '', last = 0, m;
    RE.lastIndex = 0;
    while ((m = RE.exec(text))) {
      const gi = m.slice(1).findIndex((g) => g !== undefined);
      out += escHtml(text.slice(last, m.index));
      out += `<span class="fp-gram" data-gram="${PHRASES[gi][1]}">${escHtml(m[0])}</span>`;
      last = m.index + m[0].length;
    }
    return out + escHtml(text.slice(last));
  }

  function topicFor(text) {
    RE.lastIndex = 0;
    const m = RE.exec(String(text));
    if (!m || m[0].length !== String(text).trim().length) return null;
    return PHRASES[m.slice(1).findIndex((g) => g !== undefined)][1];
  }

  // ------------------------------------------------------------------ suffixes
  const V = U + 'finnish-vocabulary/words-ending-in/';
  const SUFFIX_PAGES = {
    '-inen': V + 'words-ending-in-inen-derivational-suffix-johdin-johdos',
    '-nto': V + 'words-ending-in-nto-nto', '-ntö': V + 'words-ending-in-nto-nto',
    '-mus': V + 'words-ending-in-mus-sopimus-taipumus-rintamus', '-mys': V + 'words-ending-in-mus-sopimus-taipumus-rintamus',
    '-kko': V + 'words-ending-in-kko-or-kko-finnish-derivation', '-kkö': V + 'words-ending-in-kko-or-kko-finnish-derivation',
    '-la': V + 'places-ending-in-la-or-la', '-lä': V + 'places-ending-in-la-or-la',
    '-mainen': V + 'finnish-suffix-mainen-mainen-ish-like', '-mäinen': V + 'finnish-suffix-mainen-mainen-ish-like',
    '-in': V + 'words-ending-in-in-keitin-soitin-puhelin',
    '-ma': V + 'words-ending-in-ma-sattuma-syntyma-unelma', '-mä': V + 'words-ending-in-ma-sattuma-syntyma-unelma',
    '-uus': V + 'words-ending-in-uus-yys-uus-uude', '-yys': V + 'words-ending-in-uus-yys-uus-uude',
    '-us': V + 'us-ukse-versus-us-ude', '-ys': V + 'us-ukse-versus-us-ude',
    '-sto': V + 'words-ending-in-sto-sto', '-stö': V + 'words-ending-in-sto-sto',
    '-tar': V + 'words-ending-in-tar-kuningatar', '-tär': V + 'words-ending-in-tar-kuningatar',
    '-nta': V + 'words-ending-in-nta-nta', '-ntä': V + 'words-ending-in-nta-nta',
    '-ton': V + 'words-ending-in-ton', '-tön': V + 'words-ending-in-ton', '-maton': V + 'words-ending-in-ton', '-mätön': V + 'words-ending-in-ton',
    '-llinen': V + 'words-ending-in-llinen-finnish-vocabulary',
    '-ja': V + 'words-ending-in-ja-ija-opiskelija-opettaja', '-jä': V + 'words-ending-in-ja-ija-opiskelija-opettaja',
    '-ija': V + 'words-ending-in-ja-ija-opiskelija-opettaja', '-ijä': V + 'words-ending-in-ja-ija-opiskelija-opettaja',
    '-nen': V + 'nouns-ending-in-nen-ihminen-lautanen-tiainen',
    '-ottaa': V + 'verbs-ending-in-ottaa-and-oittaa-ehdottaa-kirjoittaa', '-oittaa': V + 'verbs-ending-in-ottaa-and-oittaa-ehdottaa-kirjoittaa',
    '-utua': VERBS + 'types-of-verbs/automative-verbs-utu-yty-korjautua-uusiutua', '-ytyä': VERBS + 'types-of-verbs/automative-verbs-utu-yty-korjautua-uusiutua',
    '-ttaa': VERBS + 'types-of-verbs/causative-verbs-ttaa-transitivity-loppua-lopettaa', '-ttää': VERBS + 'types-of-verbs/causative-verbs-ttaa-transitivity-loppua-lopettaa',
    'epä-': V + 'finnish-prefix-epa-for-negation-non-un',
  };
  const DERIVATION_OVERVIEW = G + 'morphology/overview-articles-regarding-derivational-suffixes';
  const isAffix = (t) => /^-[\p{L}]|[\p{L}]-$/u.test(String(t).trim());
  const wiktionaryUrl = (affix) => `https://en.wiktionary.org/wiki/${encodeURIComponent(affix)}#Finnish`;

  const api = { TOPICS, linkify, topicFor, SUFFIX_PAGES, DERIVATION_OVERVIEW, isAffix, wiktionaryUrl };
  root.FiGrammar = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
