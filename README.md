# Quizfabrik

Prototype til Basic B. GitHub Issues er køen. n8n styrer status, og en lokal Python-runner starter Codex CLI. Målet er at bygge en lille dansk semesterquiz med HTML, CSS og JavaScript. [Opgaver og evalueringslog](docs/opgaver.md).

```mermaid
flowchart LR
  U[Studerende] -->|Idé, svar og Approved| G[GitHub Issues]
  G <-->|Polling via lokal GitHub-adapter| N[n8n]
  N <-->|Opgave og forslag| O[Ollama Qwen3 4B]
  N <-->|HTTP start, result, ack| R[Python-runner]
  R -->|Egen klon på issue-N| C[Codex CLI]
  C -->|done, question, stuck| R
  R -->|Push branch| G
  N -->|Opret kladde| P[GitHub PR]
  U -->|Test, review og merge| P
  P -->|Status| N
```

## Lokal opsætning på Mac

Brug Docker Desktop, Ollama, Git, gh, Python 3.9+, Node 22+ og Codex CLI på PATH. Kør fra projektroden. Brug kun din egen GitHub-konto. Tjek at main indeholder projektfilerne før første push.

1. Log på med `gh auth login` og `codex login`. Hent modellen med `ollama pull qwen3:4b`.
2. `python3 factory/setup.py` opretter et offentligt repo ved første kørsel og sætter ni labels. Kontrollér origin først.
3. Hvis .env mangler, kør `(umask 077; printf 'FACTORY_KEY=%s\n' "$(openssl rand -hex 32)" > .env)`. Hold filen privat.
4. Gennemgå workflow-JSON og kør `sh factory/import.sh`. Det stopper projektets n8n og importerer de fire flows. Start med `sh factory/start.sh`. Hold terminalen åben.
5. Opret din lokale ejerkonto på http://localhost:5678 og publicér de fire Quiz-workflows efter gennemgang. Test manuelt før publicering. Ved ændringer redigeres JS-filerne i factory, derefter køres `python3 factory/generate.py` og `node factory/test.cjs`. Gennemgå diff og importér på ny efter review.

## Fra idé til kode

Brug **én statuslabel ad gangen**. Kun ejeren må godkende. Brug et personligt repo uden andre med skriverettigheder. Arbejd i rækkefølge og merge afhængigheder før næste godkendelse.

1. **Refinement** læser Ideas hvert minut og skifter til Refining. [Prompt og skema](factory/01_Refinement.js) adskiller mål, formål og afgrænsning fra observerbare kriterier og åbne spørgsmål. Det gør antagelser synlige inden godkendelse. Kommentér under Ready for approval for en ny version. Læs altid forslaget kritisk.
2. **Start** finder Approved og sætter Building. Runneren låser en plads og svarer straks. Codex arbejder i en separat klon i .runtime. Kun ændringer under quiz/ tilføjes af runneren. Arbejdet fra et afbrudt forsøg pushes ikke.
3. **Resultat** henter resultatet. Ved Waiting for you giver dit svar på issuet tilladelse til genstart via Approved. Ved Stuck læser du loggen i .runtime og vælger selv Approved eller lukning. Timeout for Codex er 30 minutter. Et vellykket svar giver en kladde-PR og Your QA.
4. **QA** ser efter merge eller lukket issue og sætter Done. Gennemgå diff, kør test og afprøv i browseren før du selv merger. Ved afvisning luk også issuet. Ved rettelse kommentér på issuet og sæt Approved igen.

## Test og grænser

`node factory/test.cjs` tester workflowkoden med simulerede API-svar. `REAL_MODEL=1 node factory/test.cjs` bruger lokal Ollama med en fiktiv idé. Ingen af disse kørsler tæller som eksamensopgaver.

Denne Basic B-version bruger gh på værten som adapter for n8n. Nøglen i .env giver adgang til adapteren. Importér kun betroede workflows, da de kan læse miljøet. Runneren lytter på loopback. Codex bruger workspace-write under din konto. Det giver ikke Advanced-isolation. Testresultater er agentens egne oplysninger. Runneren verificerer endnu ikke tests eller ændrede testfiler. Hold hemmeligheder ude af repo, issues og logs. Del aldrig .runtime eller .env.

Prototypen læser højst 100 issues, PR'er og kommentarer pr. opslag. Ved nedbrud mellem Building og jobstart skal du kontrollere runneren og manuelt genindsætte opgaven i køen. Kun ét runner-program må være startet. Lokale kloner og logs bevares til fejlsøgning.
