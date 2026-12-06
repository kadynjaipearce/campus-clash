# RedReports pitch script

Three minutes, three speakers, then five minutes of questions. Speaker 2 drives the laptop the whole time.

Before going on stage: open `/demo` on the live site, leave it on step 1, and make sure the window is at least 1280 wide.

## Speaker 1: the problem (0:00 to 0:45)

> When you see a GP, a lot of the paperwork is already handled. AI note-takers listen to the consult and write it up.
>
> What isn't handled is what comes back afterwards. A few days later the lab sends the results. For a yearly check-up that can be a ten-page PDF, with over a hundred numbers on it.
>
> The GP has to read every line, remember what they were worried about at the visit, and spot the two or three lines that matter. They do this for dozens of reports a day, in between patients.
>
> The challenge asked for humans in the loop. We didn't build something that makes the decision. We built something that does the reading, so the GP can spend their time on the decision.

## Speaker 2: the demo (0:45 to 2:15)

**Step 1, the patient** (on screen as you start)

> This is Marcus. He's 51, on blood pressure tablets, and his dad had a heart attack at 61. Last year his kidney function was 68. His GP's note from the visit says he has type 2 diabetes.
>
> His results have just come back. Ten pages.

**Click "Scan the report".**

**Step 2, the scan.** Talk over it. It takes about 12 seconds.

> RedReports is reading the actual PDF, one page at a time.
>
> Page 3: green. A kidney damage test, and it's normal.
>
> Page 4: purple. His blood sugar is normal, and it has been for three years. So the diabetes in his notes doesn't match his results.
>
> Page 6: two red lines. Kidney function is down from 68 to 54, and bad cholesterol is up.

**When it finishes, point at "What the doctor now knows".**

> In about ten seconds the GP knows this: his kidneys have dropped, and his tablet might be the reason. His cholesterol is up, and with his family history that matters. And his notes have a mistake in them.

**Click "Open the review".**

**Step 3, the review**

> Now the GP takes over. Here's the kidney result, highlighted on the page so they can check it against the source.
>
> There's a suggested next step, written by AI. The GP can use it, change it, or ignore it. Either way they have to write why, and decide.

**Press U to use the suggestion, type a few words of reasoning, then press A to acknowledge.**

> And they can't sign off the report until every one of these six results has a decision from them.

## Speaker 3: how it works and what's next (2:15 to 3:00)

> Two things about how this works.
>
> First, the numbers are never guessed. Code pulls every result out of the PDF exactly: the value, the lab's flag, the normal range and last year's value. Claude then reads those results next to the GP's note, picks out what matters and spots where the note is wrong. Then code checks every finding against the PDF and drops anything that isn't really there. We have tests that prove it on the real report.
>
> Second, the AI only writes suggestions. It never signs anything. Every result needs a human decision and a reason, and that reason is kept with the report.
>
> Today it reads lab tables like this one. Next, we want it to read more lab formats and connect to the software GPs already use.
>
> RedReports: the computer reads the report, the doctor makes the call. Thank you.

## Questions you might get

**"Is the AI reading the PDF?"**
Both, in two steps. Code pulls the numbers out of the PDF exactly, because a GP can't risk a misread number. Claude Sonnet 5.5 then decides which results matter, spots where the note disagrees and explains it in plain English. Code checks every finding against the PDF, and every number in Claude's wording is tested against the report too.

**"Is the demo live?"**
The scan on stage plays a saved answer from a real Claude run, so it can't fail on venue wifi. The suggestions on the review page are live calls.

**"What if the AI suggestion is wrong?"**
The GP has to decide on every result and write why before they can sign off. A suggestion is never applied on its own.

**"Does it work on any lab report?"**
Not yet. It reads number tables like blood tests. Written reports, like a skin biopsy, it doesn't read yet. We have a test that proves that, so we know where it stops.

**"Is this real patient data?"**
No. Every patient and report is made up. Real data would need an agreement with each practice and lab first.

**"How does it know about the diabetes note?"**
Claude compares the note with the results and quotes the part that doesn't match. Code then checks that quote really is in the note and the blood sugar value really is on the report. The note itself is made up for the demo, like all the data.

**"Does it learn from the GP?"**
Not yet. The GP's reasoning is saved with each decision, so the plan is to use those past decisions to improve future suggestions. That part isn't built.

**"Why not just use ChatGPT on the PDF?"**
It can make up or misread a number, and a GP can't afford that. We pull the numbers out exactly and point to the line on the page they came from.
