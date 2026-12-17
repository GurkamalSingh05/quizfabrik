# Quizfabrik

Prototype med isoleret agent (Advanced 2). GitHub Issues er køen. n8n styrer status, og en lokal Python-runner starter Codex CLI. Produktet er en dansk Git-quiz med fem spørgsmål. Åbn [quiz/index.html](quiz/index.html) lokalt. [Opgaver og evalueringslog](docs/opgaver.md).

```mermaid
flowchart LR
  U[Studerende] -->|Idé, svar og Approved| G[GitHub Issues]
  G <-->|Polling via lokal GitHub-adapter| N[n8n]
  N <-->|06 gemmer, 01 og 07 søger| M[Neo4j]
  N <-->|Vektorer| E[Ollama all-minilm]
  N <-->|Opgave og forslag| O[Ollama Qwen3 4B]
  N <-->|HTTP start, result, ack| R[Python-runner]
  R -->|Opgave og udvalgte quizfiler via stdin| C[Codex CLI i Docker uden netværk]
  C -->|Modelkald via stdout| R
  R <-->|Fast lokalt endpoint| Q[Ollama Qwen2.5 1.5B]
  C -->|done, question, stuck| R
  R -->|07 MCP med separat nøgle| N
  R -->|Push branch| G
  N -->|Opret kladde| P[GitHub PR]
  U -->|Test, review og merge| P
  P -->|Status| N
```

## Aflevering

- [Fem opgaver, issues, pull requests, målinger og kontrolforsøg](docs/opgaver.md)
- [Systemprompt, JSON-skema og specifikationsskabelon](factory/01_Refinement.js) i noderne Prompt og skabelon og Kontrollér AI-svar
- [Seks n8n-workflows](workflows/) og [runner](factory/runner.py)
- [Hukommelsesopslag](factory/recall.js) og [lagring](factory/06_Hukommelse.js)

### Test fra projektroden

```sh
node --test quiz/quiz.test.js
node factory/test.cjs
node factory/test_review.cjs
node factory/test_memory.cjs
(cd factory && VERIFY_AGENT=1 VERIFY_DOCKER=1 python3 -m unittest discover)
```

Sidste linje kræver den lokale Docker-opsætning nedenfor.

## Lokal opsætning på Mac

Brug Docker Desktop, Ollama, Git, gh, Python 3.9+, Node 22+. Kør fra projektroden. Brug kun din egen GitHub-konto. Tjek at main indeholder projektfilerne før første push.

1. Log på med `gh auth login`. Byg agenten fra projektroden med `docker build -t quizfabrik-agent:1 factory/isolated`. Hent modellerne med `ollama pull qwen3:4b` til refinement og `ollama pull qwen2.5:1.5b` til Codex.
2. `python3 factory/setup.py` opretter et offentligt repo ved første kørsel og sætter ti labels. Kontrollér origin først.
3. Hvis .env mangler, kør `(umask 077; printf 'FACTORY_KEY=%s\n' "$(openssl rand -hex 32)" > .env)`. Hold filen privat.
4. Gennemgå workflow-JSON og kør `sh factory/import.sh`. Det stopper projektets n8n og importerer de syv flows. Start med `sh factory/start.sh`. Hold terminalen åben.
5. Opret din lokale ejerkonto på http://localhost:5678 og publicér Quiz 01–04 efter gennemgang. Aktivér 05 separat efter en forhåndsvisning. Vent med 06 til Neo4j er konfigureret. Aktivér kun 07 via afsnittet om MCP. Test manuelt før publicering. Ved ændringer redigeres JS-filerne i factory, derefter køres `python3 factory/generate.py` og `node factory/test.cjs`. Gennemgå diff og importér på ny efter review.

## Fra idé til kode

Brug **én statuslabel ad gangen**. Kun ejeren må godkende. Brug et personligt repo uden andre med skriverettigheder. Arbejd i rækkefølge og merge afhængigheder før næste godkendelse.

1. **Refinement** læser Ideas hvert minut og skifter til Refining. [Prompt](factory/prompt.txt) og [skema](factory/01_Refinement.js) adskiller mål, formål og afgrænsning fra observerbare kriterier og åbne spørgsmål. Det gør antagelser synlige inden godkendelse. Kommentér under Ready for approval for en ny version. Læs altid forslaget kritisk.
2. **Start** finder Approved og sætter Building. Runneren låser en plads og svarer straks. Runneren beholder klonen i .runtime og sender et udsnit til Codex i Docker. Kun ændringer under quiz/ tilføjes af runneren. Arbejdet fra et afbrudt forsøg pushes ikke.
3. **Resultat** henter resultatet. Ved Waiting for you giver dit svar på issuet tilladelse til genstart via Approved. Ved Stuck læser du loggen i .runtime og vælger selv Approved eller lukning. Timeout for Codex er 30 minutter. Et vellykket svar giver en kladde-PR og Your QA.
4. **QA** ser efter merge eller lukket issue og sætter Done. Gennemgå diff, kør test og afprøv i browseren før du selv merger. Ved afvisning luk også issuet. Ved rettelse kommentér på issuet og sæt Approved igen.

## Visuel gennemgang af 01 Refinement

Begge startknapper i det rigtige workflow kan medføre ændringer på GitHub. Brug den upublicerede demo til en mundtlig gennemgang. Kør `python3 factory/demo.py` for at generere `.runtime/checks/demo.json`. Demoen erstatter GitHub-kald med et fast issue og bruger stadig lokal Ollama. Den simulerer den normale vej fra Ideas og skal forblive upubliceret.

1. **Hvert minut** eller **Manuel test** starter samme forløb. **Hent åbne issues** og **Find idé eller ejersvar** udvælger højst én opgave. En tom liste stopper kørslen.
2. **Svar til coding-agent?** sender kun et ejersvar på en tidligere godkendt opgave i Waiting for you tilbage i køen. Ved feedback på en specifikation går opgaven til Refining.
3. **Forslag allerede gemt?** springer modelkaldet over, hvis et forslag allerede blev gemt før en afbrydelse.
4. **Hukommelse aktiv?** sender idéen til Ollama, hvis Neo4j er konfigureret. **Find lignende opgaver** søger i grafen. **Vælg op til tre opgaver** sorterer resultaterne. Ved manglende adgang eller fejl fortsætter forslaget uden historik.
5. **Prompt og skabelon** samler de faste instruktioner, ejerens input og JSON Schema. **Spørg Qwen3 via Ollama** er et HTTP-kald.
6. **Kontrollér AI-svar** tjekker felter og 2–4 kriterier. Et ugyldigt svar stopper kørslen i Refining. Næste minut prøver workflowet igen. Et gyldigt svar kan stadig indeholde faglige fejl.
7. **Skriv forslag på GitHub** gemmer kommentaren. **Ready for approval** overlader beslutningen til ejeren.

Ved opdatering af dette ene workflow skal ejeren efter review åbne Quiz01, erstatte de gamle noder med indholdet af [workflowfilen](workflows/01_Refinement.json), gennemgå forbindelser og publicere. Behold kun én publiceret udgave. Kontrollér en tidsstyret kørsel i Executions.

## Visuel gennemgang af Start, Resultat og QA

`python3 factory/demo.py` genererer også tre selvstændige demonstrationer i `.runtime/checks/demos/`. De har ingen forbindelse til runneren eller GitHub og kræver ingen model. Brug manuel kørsel. Hver demo simulerer sin egen starttilstand for issue 42. Data sendes ikke mellem demoerne.

| Workflow | Start i demo | Hvad skal du følge? |
| --- | --- | --- |
| 02 Start | Approved | En ledig runner, en godkendt specifikation, Building og startkvitteringen. Et afvist job går til Stuck. |
| 03 Resultat | Building med færdig kode | En kladde-PR og Your QA. Følg også sidegrenene til Waiting for you og Stuck. Runneren frigives efter behandling. |
| 04 QA | Your QA med merget PR | Match issue-42 med issue 42. Merge eller lukket issue giver Done. En åben PR kan flytte en Building-opgave til Your QA når runneren er ledig. |

De rigtige workflows deler tilstand via GitHub og runneren. Hvert workflow starter uafhængigt hvert minut. En gren uden forbindelse ved en tom kø afslutter den aktuelle kørsel. Næste minut kontrolleres køen igen. Gennemgå de genererede filer i workflows/ før manuel import. Publicér aldrig demoerne.

## Test og grænser

`node factory/test.cjs` tester workflowkoden med simulerede API-svar. `REAL_MODEL=1 node factory/test.cjs` bruger lokal Ollama med en fiktiv idé. Ingen af disse kørsler tæller som eksamensopgaver.

Runneren bruger gh på værten som adapter for n8n. Nøglen i .env giver adgang til adapteren. Importér kun betroede workflows, da de kan læse miljøet. Runneren lytter på loopback. Hold hemmeligheder ude af repo, issues og logs. Del aldrig .runtime eller .env.

Prototypen læser højst 100 issues, PR'er og kommentarer pr. opslag. Ved nedbrud mellem Building og jobstart skal du kontrollere runneren og manuelt genindsætte opgaven i køen. Kun ét runner-program må være startet. Lokale kloner og logs bevares til fejlsøgning.

## Advanced 1 – kontrol inden push

Runneren kræver ændringer i quizzens HTML, CSS, SVG eller JavaScript. Den eksporterer den staged quiz til en midlertidig mappe og kører `node --test` på `quiz/*.test.js` i en skrivebeskyttet Docker-container uden netværk med Node fra det lokale n8n-image. Manglende kodeændring, manglende hovedtest, fejl eller ufuldstændig testkørsel giver Stuck før push. Dockerfejl stopper også jobbet. Se den lokale joblog for detaljer.

03 Resultat viser antallet af beståede tests ved oprettelse eller i en ny kommentar ved genkørsel. Ændringer i eksisterende testfiler i forhold til origin/main eller ændringer under .github/ udløser en advarsel og PR-labelen Flagged. Runneren medtager kun quiz/ i sit commit. Flagged kræver menneskelig vurdering. En grøn testkørsel kan stadig overse visuelle fejl.

Test lokalt med `node factory/test.cjs` og `(cd factory && VERIFY_DOCKER=1 python3 -m unittest test_runner test_verify)`. Før aktivering skal Flagged findes som repo-label, Docker være startet og n8nio/n8n:latest være lokalt tilgængeligt. Når køen er tom, opdatér runner og workflow 03 samlet efter review. I den første testversion kørte Codex på værten. Den nuværende version isolerer også agenten som beskrevet nedenfor.

## Advanced 2 – isoleret Codex

Byg imaget som angivet ovenfor ved hver ændring i factory/isolated. Kør fra projektroden:

```sh
(cd factory && VERIFY_AGENT=1 VERIFY_DOCKER=1 python3 -m unittest test_runner test_verify test_isolation)
```

Runneren starter en kortlivet container som uid 1000 med skrivebeskyttet rodfilsystem og midlertidigt arbejdsområde. Docker bruger `--network=none` uden delte mapper. Kun loopback findes i containeren. En intern HTTP-bro formidler Codex-kald over standard input/output. Værten vælger altid lokal Qwen2.5 1.5B på 127.0.0.1:11434/v1/responses. Agenten modtager hverken Git-klonen, Docker-socket eller værtens login. GitHub-adapteren og push bliver hos runneren.

Codex kører i read-only og leverer strukturerede tekstrettelser. Broen kræver entydige tekstmatch. Runneren validerer filnavne og filtyper før skrivning. Derefter kører den den samlede testsuite i en separat container før push. Ved fejl stopper jobbet uden automatisk skift til en agent på værten. Kontrollér stadig ændringerne manuelt.

Begrænsning på denne Mac: Angiv relevante eksisterende filnavne i opgaven, fx style.css. Uden navne vælges index.html og quiz.js. Samlet opgave og udvalgt filtekst over 8.000 tegn udløser et afklaringsspørgsmål. Grænsen er et skøn, ikke en tokenmåling. Nye filer, undermapper og sletning understøttes ikke i denne version. Brug korte, præcise opgaver. Den lokale model kan fejle eller levere ugyldig JSON.

## 05 AI-review

[Workflow 05](workflows/05_AI_review.json) sammenholder den seneste specifikation og efterfølgende ejerfeedback med GitHubs tekstændringer. Qwen3 4B vurderer opgaven, mens Qwen2.5 1.5B bruges til kodning. En vurdering er rådgivende og dokumenterer ikke, at tests er kørt. Ejeren træffer beslutningen om merge.

1. Importér kun 05 ved opgradering. Brug Manuel test og se output fra Vis udkast. Denne vej sender ingen kommentarer. En åben PR som #20 kan bruges i demoen.
2. Efter publicering gennemgår den planlagte kørsel højst én åben PR pr. minut. Den kræver en ejeroprettet issue-N-branch i samme repo, main som mål, Closes-referencen og Your QA på issuet. PR-numre til og med 20 er reserveret til tidligere forsøg og springes over automatisk. Tilpas grænsen i factory/05_AI_review.js ved genbrug i andre repos.
3. Ved en ny commit kan der skrives en ny kommentar. Inden publicering kontrolleres status, eksisterende markør og commit igen. Overlappende kørsler kan stadig give dubletter. Workflowet ændrer hverken labels, godkendelser eller kode.
4. Kun første side med 100 åbne PR'er behandles. Tråde med mindst 100 kommentarer springes over. Manglende tekstpatches, mindst 100 filer, filer uden for quiz/ eller over 8.000 tegn i prompten kræver manuel kontrol. Se Executions ved fejl. En afbrudt gennemgang kan blive forsøgt igen ved næste kørsel.

Test med `node factory/test_review.cjs`. Brug `node factory/test_review.cjs --preview20` til en lokal, skrivebeskyttet prøve på PR #20, mens den er åben med Your QA. Første forsøg på #20 gav et fejlagtigt svar om manglende data. Efter adskillelse af opgave og diff genkendte modellen farveskiftet. Ét eksempel er ikke tilstrækkeligt til at bedømme kvaliteten generelt.

## 06 Hukommelse og opslag i 01

n8n skriver og læser Neo4j via parameteriseret Cypher. [06 Hukommelse](workflows/06_Hukommelse.json) henter op til ti nye eller opdaterede Done-issues pr. kørsel. Hver Task gemmer titel, tekst, udfald, PR-nummer, spørgsmål, ejerfeedback og eventuelle afvisningsgrunde. Skriv en begrundelse som `Afvist: ...` i en ejerkommentar på issuet. Uden den markering gemmes kommentaren som feedback. Der gættes aldrig på en årsag. En lukket opgave er ikke nødvendigvis en accepteret løsning.

Grafen forbinder opgaver gennem filer med `(t:Task)-[:CHANGED]->(f:File)<-[:CHANGED]-(anden:Task)`. Filnavne kommer fra PR-diffen. Opgaver uden PR kan gemmes uden filer. Data hentes fra de første 100 issues, PR'er, kommentarer og filer. Synkronisering bruger issuets updated_at. En ændring kun på en PR udløser ikke nødvendigvis et nyt opslag. Databasen er til ét repo.

[01 Refinement](workflows/01_Refinement.json) bruger Ollama all-minilm:22m til at finde op til seks vektorkandidater med en cosinusscore på mindst 0,60 i Neo4j. Hvert fælles ord på mindst fire bogstaver i tidligere titler giver et tillæg på 0,08. De tre øverste resultater med filrelationer sendes som baggrund til Qwen3. Rangeringen er en heuristik. Gennemgå fortsat forslagene. Ved en utilgængelig database eller model fortsætter 01 uden historik. Se memoryStatus i Find lignende opgaver.

### Lokal opsætning efter review

1. Hent modellen med `ollama pull all-minilm:22m`. Sørg for, at køen er tom. Start med `sh factory/memory.sh up -d neo4j`. Vent på Started i Neo4js log. Kør derefter `sh factory/memory.sh up -d n8n`. Dette genopretter n8n-containeren med den eksisterende datavolumen og et ekstra privat netværk. Neo4j har ingen publicerede porte.
2. Gem den automatisk genererede nøgle i `.runtime/quizfabrik.memory` privat sammen med databasen. Genskab ikke nøglen ved genstart. Kun betroede workflows må få adgang til miljøet. Brug `sh factory/memory.sh` som erstatning for `docker compose` ved drift med hukommelse.
3. Importér og kør 06 manuelt, og kontrollér numre og filer. Importér først derefter den nye 01. Publicér begge efter gennemgang, og behold kun én aktiv 01. Manuel kørsel af 01 kan ændre GitHub.
4. Test med `node factory/test_memory.cjs`. Kør `python3 factory/demo_memory.py` for at generere en separat, skrivebeskyttet n8n-demo i `.runtime/checks/recall.json`. Den bruger en fiktiv idé om point uden GitHub-adgang og kræver en fyldt graf. Kontrollér både history og prompten, før du vurderer AI-svaret.

## 07 MCP – valgfrit opslag under kodning

[Quiz07](workflows/07_MCP.json) forbinder MCP Server Trigger med ét værktøj, `search_past_tasks`. Mens 01 bruger vektorer automatisk før godkendelse, kan agenten her slå et ord op i titlerne på tidligere flettede opgaver under kodning.

1. Aktivér 06 og kontrollér, at der er gemte opgaver. Kør én gang fra projektroden med den lokale n8n i gang: `sh factory/install_mcp.sh`. Det installerer en separat Bearer-nøgle og publicerer 07. Hold `.runtime/quiz-mcp.key` privat. Genstart runneren efter kodeændringer, når den er ledig.
2. Prøv uden at starte kodning eller ændre GitHub: `PYTHONPATH=factory python3 -c "from pathlib import Path; from quiz_mcp import search_past_tasks; print(search_past_tasks('point',Path('.runtime/quiz-mcp.key').read_text().strip()))"`.
3. Hvis historik er nødvendig, skriv eksempelvis “Brug search_past_tasks med søgeordet point” i den opgave, du godkender. Uden værktøjsnavnet er der ingen ekstra modelkald. Med navnet vælger agenten i en første isoleret kørsel et søgeord eller at springe over. Ved fravalg, fejl eller ingen fund beder runneren om afklaring. Ellers får næste kørsel op til tre resultater. Begge deler tidsgrænsen på 30 minutter.

Runneren er MCP-klient på den faste adresse `http://127.0.0.1:5678/mcp/quiz-memory`. Agenten får hverken netværk, nøgle eller mulighed for at vælge URL eller Cypher. Den faste forespørgsel læser kun nummer, titel og op til fire quizfilnavne pr. opgave. Den bruger n8n's eksisterende Neo4j-konto, som også bruges til lagring i 06. Skrivebegrænsningen ligger dermed i værktøjet. Historik ændrer ikke valget af filer. Kontrollér fund i den lokale joblog og gennemgå stadig rettelsen før merge.
