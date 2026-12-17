# Semesterquiz

En browserquiz om Git og HTTP. Ét spørgsmål ad gangen. Opret én idé ad gangen på GitHub med label Ideas. Tilføj nummeret på den nødvendige, mergede opgave.

| Nr. | Idé til issue | Kræver |
| --- | --- | --- |
| 1 | Vis ét dansk spørgsmål om Git med tre svar som knapper. Svarene behøver endnu ingen funktion. | – |
| 2 | Vis korrekt eller forkert efter et klik. Lås valget efter første klik. | 1 |
| 3 | Tilføj en Næste-knap efter besvarelse, fem spørgsmål og en afslutning. | 2 |
| 4 | Giv et point pr. rigtigt svar og vis det samlede resultat til sidst. | 3 |
| 5 | Lad spilleren prøve igen med nul point og alle valg låst op. | 4 |
| 6 | Vis fremskridt som spørgsmål 2 af 5. | 3 |
| 7 | Tilføj en valgfri kategori med fem HTTP-spørgsmål. | 5 |
| 8 | Bland spørgsmålenes rækkefølge uden gentagelser. | 3 |
| 9 | Gem bedste resultat pr. kategori i browseren. | 7 |
| 10 | Vis fejlbesvarelser med en kort forklaring til slut. | 4 |
| 11 | Tilføj en valgfri tidsgrænse pr. spørgsmål. | 5 |

## Evaluering af de fem gennemførte opgaver

Den 14.–15. december 2026 blev alle fem opgaver merget og markeret `Done`. Fire af fem (80 %) blev accepteret efter første kodeforsøg. Tabellen følger den faktiske rækkefølge på GitHub. Robotdesignet blev en selvstændig opgave, og genstart fra idélisten indgik ikke i de fem leverancer.

| Opgave og issue | PR | Building → Your QA | Forsøg | Spørgsmål og stop | Test og menneskelig beslutning |
| --- | --- | ---: | ---: | --- | --- |
| 1. [Første spørgsmål](https://github.com/GurkamalSingh05/quizfabrik/issues/1) | [#3](https://github.com/GurkamalSingh05/quizfabrik/pull/3) | 39 s | 1 | Før godkendelse præciserede brugeren, at knapperne måtte være deaktiverede, og angav spørgsmålets ordlyd. | 3/3 tests bestod. Brugeren åbnede quizzen og kontrollerede spørgsmålet og de tre svar før merge. |
| 2. [Robotdesign](https://github.com/GurkamalSingh05/quizfabrik/issues/4) | [#5](https://github.com/GurkamalSingh05/quizfabrik/pull/5) | 149 s | 1 | Ingen registrerede stop. Agenten oplyste, at den ikke havde set layoutet i en browser. | 6/6 tests bestod. Robottemaet kunne skiftes, og svarene var fortsat deaktiverede. Merget uden kodeændringer efter første forslag. |
| 3. [Interaktive svar](https://github.com/GurkamalSingh05/quizfabrik/issues/8) | [#9](https://github.com/GurkamalSingh05/quizfabrik/pull/9) | 56 s | 1 | Ingen registrerede stop. Agenten havde ikke visuelt kontrolleret layoutet. | 9/9 tests bestod, herunder feedback ved rigtigt og forkert svar samt låsning efter første klik. Merget i første forsøg. |
| 4. [Fem spørgsmål og temaer](https://github.com/GurkamalSingh05/quizfabrik/issues/10) | [#11](https://github.com/GurkamalSingh05/quizfabrik/pull/11) | 116 s + 55 s | 2 | Brugeren præciserede temaer og facit før godkendelse. Ved gennemgang af første version fandt brugeren tre A’er og bad om en rettelse. | 10/10 tests bestod i begge versioner. Først efter rettelsen til A, B og C og en regressionstest blev PR’en merget. |
| 5. [Point og resultatskærm](https://github.com/GurkamalSingh05/quizfabrik/issues/12) | [#13](https://github.com/GurkamalSingh05/quizfabrik/pull/13) | 55 s | 1 | Ingen registrerede stop. | 13/13 tests bestod. En browsertest bekræftede 0, 3 og 5 point. Brugeren spillede selv quizzen og mergede PR’en. |

### Målemetode og kontrolgrundlag

Et forsøg er ét job i den lokale runners `.runtime/history.jsonl`. Afklaringer før kodning tæller ikke som nye kodeforsøg. Første forsøg tæller som en succes, når den første kodeversion blev merget uden efterfølgende rettelser. Alle seks job returnerede `done`. Ingen af de fem issues fik labelen `Stuck` eller `Waiting for you` i de gennemgåede forløb.

Tiden i hovedtabellen går fra GitHubs registrering af `Building` til `Your QA`, hvor resultatet var klar til gennemgang. De seks intervaller udgjorde **7 min. 50 sek.** i alt, svarende til **1 min. 34 sek. pr. opgave** inklusive rettelsen. Ventetid på brugerens feedback, godkendelse og merge er udeladt. Runnerens egen registrerede køretid var samlet **4 min. 27 sek.** Forskellen omfatter bl.a. ventetid på, at workflowet henter resultatet.

| Issue | Dato og start i UTC | Klar til QA i UTC | Runner | Commit i PR |
| --- | --- | --- | ---: | --- |
| #1 | 14/12 19:40:58 | 19:41:37 | 29 s | `94bc0b4` |
| #4 | 14/12 20:19:24 | 20:21:53 | 52 s | `8a8ed6c` |
| #8 | 15/12 00:02:54 | 00:03:50 | 44 s | `418dae5` |
| #10 | 15/12 00:36:54 | 00:38:50 | 79 s | `8f4c9b5` |
| #10 rettelse | 15/12 00:44:54 | 00:45:49 | 31 s | `2287161` |
| #12 | 15/12 00:57:54 | 00:58:49 | 32 s | `b853eb3` |

Testene blev genkørt med `node --test quiz/quiz.test.js` på alle seks versioner. Antallene gælder den samlede testsuite i hver version, så flere af de samme tests går igen.

### Hvad viste den manuelle gennemgang?

På #10 blandede AI’en quizspørgsmål sammen med afklarende spørgsmål og beskrev fordelingen af temaer uklart. Brugeren præciserede kravene. Senere overså den første testsuite, at alle tre svar var mærket A. Brugeren fangede fejlen, og den næste kørsel rettede bogstaverne og udvidede testen. Det viser, hvorfor både specifikationen og den færdige brugerflade skal gennemgås.

Ved næste evaluering bør prompten skelne tydeligt mellem quizindhold og uafklarede krav. En browsertest bør desuden kontrollere de synlige svarbogstaver ved hvert spørgsmålsskift. De fem opgaver bygger på hinanden i samme quiz, så succesraten beskriver dette forløb og kan ikke alene forudsige resultatet i andre projekter.

### Separat kontrolforsøg med Advanced 1 den 15. december 2026

[Issue #15](https://github.com/GurkamalSingh05/quizfabrik/issues/15) afprøvede workflow 02 og 03 med en manuelt godkendt testspecifikation. Forsøget tæller ikke med i de fem udviklingsopgaver. Agenten fik til opgave at tilføje en CSS-kommentar og én bevidst fejlende test. Agenten meldte `done`, fordi den havde fremstillet det ønskede testeksempel.

Runneren kørte selv testene i Docker. 13 af 14 bestod, og kun `Advanced 1 kontrol` fejlede. Runneren stoppede efter 14 sekunder før commit og push. n8n skrev en fejlkommentar og satte `Stuck`. GitHub havde ingen branch eller PR for issue-15, og main var stadig på `df0d900`. Den præcise fejl fremgik kun af den lokale log. Forsøget dokumenterer afvisning ved testfejl. Det afprøvede hverken Flagged eller en vellykket PR i drift.

### Kontrol af Flagged den 15. december 2026

[Issue #16](https://github.com/GurkamalSingh05/quizfabrik/issues/16) var et separat kontrolforsøg uden for de fem udviklingsopgaver. Efter manuel godkendelse tilføjede agenten én kommentar i quiz/style.css og én i den eksisterende quiz/quiz.test.js. Runneren bekræftede 13 beståede tests og registrerede ændringen i testfilen på 30 sekunder. n8n satte issuet til `Your QA` og oprettede [PR #17](https://github.com/GurkamalSingh05/quizfabrik/pull/17) som kladde med en advarsel, labelen `Flagged` og testresultatet. Main forblev på `df0d900`.

Hvor #15 stoppede før push, nåede #16 frem til menneskelig gennemgang. Flagged viser, at en eksisterende testfil er ændret. Selv en kommentar udløste advarslen, så en reviewer må vurdere, om ændringen svækker testen. Denne kørsel afprøvede ikke ændringer i .github/.

### Isoleret agent den 15. december 2026

[Issue #19](https://github.com/GurkamalSingh05/quizfabrik/issues/19) afprøvede Advanced 2 med en manuelt godkendt specifikation. Ved en tidligere lokal prøve gav modellen et tomt søgefelt, og containeren afviste rettelsen. I kontrolforsøget angav specifikationen både den eksisterende tekst og erstatningen.

Runneren brugte 12 sekunder. Docker registrerede agentcontaineren med netværket `none` og fjernede den efter kørslen. Codex-loggen viste `read-only` og den lokale model Qwen2.5 1.5B. Runneren bekræftede 13 beståede tests i en separat container. n8n oprettede [PR #20](https://github.com/GurkamalSingh05/quizfabrik/pull/20) som kladde og satte issuet til `Your QA`. Commit `c75d169` ændrede kun `--night` fra `#061327` til `#061328` i quiz/style.css. Der var ingen ændrede tests eller Flagged-label. Main stod fortsat på `92eda5c`.

Forsøget dokumenterer én afgrænset tekstrettelse med præcis instruktion. Det siger ikke, hvordan modellen klarer større opgaver. Kontrolforsøget tæller ikke med i de fem udviklingsopgaver.

### Automatisk AI-review den 15. december 2026

[Issue #22](https://github.com/GurkamalSingh05/quizfabrik/issues/22) gentog den afgrænsede farveændring fra #19 med en manuelt godkendt specifikation. Runneren brugte 13 sekunder og bekræftede 13 beståede tests. Agentens resumé gentog mest instruktionen. Derfor blev ændringen kontrolleret direkte i [PR #23](https://github.com/GurkamalSingh05/quizfabrik/pull/23/files). Commit `f097d9e` ændrede kun `--night` i quiz/style.css fra `#061327` til `#061328`.

Workflow 05 skrev [Qwen3-vurderingen](https://github.com/GurkamalSingh05/quizfabrik/pull/23#issuecomment-7739003892) på den rigtige commit. Modellen vurderede kravet som opfyldt, gengav begge værdier korrekt og foreslog manuel kontrol. Efter næste planlagte kørsel var der stadig kun én kommentar. Issuet stod i Your QA, PR’en var en kladde, og main var uændret. Forsøget indgår ikke i de fem udviklingsopgaver.

Den første lokale forhåndsvisning på #20 havde fejlagtigt meldt manglende data. Efter adskillelse af opgavetekst og kodeændringer i prompten lykkedes både forhåndsvisningen og den automatiske kommentar. Det er samme ændring i begge tilfælde. Forsøget demonstrerer automatiseringen, men måler ikke modellens evne til at opdage en forkert løsning.

### Hukommelse den 15. december 2026

Workflow 06 lagrede #1, #4, #8, #10 og #12 med i alt 18 relationer til filer. Ved gentagelse stoppede kørslen efter søgningen efter afsluttede opgaver. Den skrivebeskyttede demo fra `factory/demo_memory.py` brugte “Vis point efter quizzen” med teksten “Vis spillerens samlede resultat efter fem Git-spørgsmål.” uden at oprette et issue.

Ved første opslag rangerede #1 (0,814) over #12 (0,808). Med en bonus på 0,08 pr. fælles ord på mindst fire tegn mellem tidligere titel og ny titel/beskrivelse blev rækkefølgen #12, #10, #4. Det er en justering på ét eksempel. En test på uafhængige idéer mangler.

Qwen3 returnerede blandt andet “Poengtallet skal være et decimaltal med to decimaler” og “Hvis spilleren har svaret på alle fem spørgsmål, skal der vises en knap til at starte ny quiz”. Begge var tilføjelser uden grundlag i idéen. Formatkontrollen accepterede svaret. Forsøget dokumenterer derfor både et relevant opslag og en begrænsning ved specifikationen.

### Separat MCP-test · 17. december 2026

En isoleret prøve med en midlertidig quizfil og den lokale 07-server indgår ikke i de fem quizopgaver. En forkert nøgle gav HTTP 403. Et ukendt ord gav ingen fund. Agenten valgte ordet `point` og runnerens MCP-opslag fandt #12 med `quiz/quiz.js` og `quiz/quiz.test.js`. En kontrol af modelinput viste opgavenummer og testfil, uden Bearer-nøglen.

Modellen gengav ikke nummeret, selv om det var med i input. Under udviklingen sprang den også et opslag over og foreslog ugyldig kode i en testfil. Derfor kræver runneren et fund før kodning, når opgaven nævner `search_past_tasks`. Loggen viser fundne numre. Et fund beviser ikke, at modellen forstår historikken. Ingen ændring blev sendt til GitHub i forsøget.
