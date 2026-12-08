# UI direction: C, outline-first

The home page is the argument itself. It shows the top claim, the strategy and four branches as an indented GSN outline. The three undeveloped branches are visible as structure, and the developed branch expands to the 3 × 3 city and outcome rows. Data rows use direction B's compact cells (events, observed rate and benchmark, with monospace numerals). The visual system is Papyrus dark glass (papyrus-home `docs/design/system.md`), with a lapis accent, 20 px glass cards and pill navigation. Headings use Source Serif 4, under system.md's long-form reading rule, and body text uses Hanken Grotesk. Light mode is derived from the dark tokens, because system.md defines none. Fonts are self-hosted in production.

Why: an interviewer sees the shape of the argument and its deliberate gaps on the first screen, which is the point of the site (J-1, J-2). The headline still comes first at 375 px.

Considered options: A, an editorial long-read, is calm but hides the structure until the Argument page. B, a ledger dashboard, is the densest but reads as a metrics page rather than an argument. Manrope headings were the strict Papyrus product default. They were rejected because this site is long-form technical reading.

Mock content is not carried over: the U3 renders' footnote "no Los Angeles margin claim" was invented copy. Statuses come from runs only.

Status: accepted by the operator, 2026-12-08. Renders: `docs/ui/03-direction/`.
