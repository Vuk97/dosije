# Сажетак случаја за штампу (PDF)

> Javna kopija dokumenta iz uredničkog repozitorijuma Dosijea. Skripte i testovi koje dokument navodi nalaze se u tom repozitorijumu, koji nije javan; ovde su navedeni kao putanje.

The brief is a two-page A4 working aid for a newsroom, archive or court researcher. It is **not an official court file, a complete case record, or a finding of guilt**. Its printed and clickable full-record address remains on both pages. The PDF uses the Serbian public case text and the existing exact status-display policy; it does not translate, summarize again, or derive a new legal conclusion.

Page one preserves the title, subtitle, category, status label and its date, legal outcome label, editorial-review qualifier, full existing summary, explicit unknowns and any recorded response/rebuttal (including its source IDs). It records the counts of events, participant roles and distinct source IDs. Participant details remain in the full route; they are not a new index in the PDF.

The second page records the public core revision and source and chronology coverage. The typesetter may use spare room on page one for complete chronology and source entries. Every shown source includes its literal ID, publisher, title, publication date or explicit missing date, and literal clickable public URL. The source index first preserves rebuttal pointers, then original record/event source order, with distinct IDs not merged merely because their URLs coincide. A missing source ID remains visibly unresolved. Event wording, raw dates, explicit date notes, publication dates, recorded classifications and scheduled markers are not promoted to new findings. Private body locators and excerpts are never copied to the brief.

If the full chronology cannot fit with the source list on two A4 pages, **all chronology events are explicitly held**, with their count and full-record link; no selective timeline is presented as complete. If even the entire source index cannot fit, the brief gives the exact displayed and omitted counts and takes a prefix of the stated source order. Mandatory narrative and rebuttal text are never clipped or shrunk to tiny type. If those fields or response source pointers cannot fit, the build fails instead of silently dropping them.

A PDF is not dynamically retractable. Before any generation the existing `izborna-tisina.js` rules examine each case and its source metadata; the entire affected brief is held rather than redacted. This conservative release mode remains until separately authorized. No election candidate/vote link is created; unchanged full routes retain their stock policy. No source body, external request or private output is necessary.

## Native build and validation

Install the declared dependencies from `requirements.txt` (ReportLab is pinned for reproducible PDF bytes; the fonts are the existing Serbian-capable public assets). Then:

```sh
python -B scripts/build_case_print_briefs.py --root . --out /tmp/dosije-case-print-briefs
python -B scripts/test_case_print_briefs.py --root .
python -OB scripts/test_case_print_briefs.py --root .
python -B scripts/test_case_print_static_integration.py --root .
```

The builder accepts only a fresh output directory and checks the public core SHA-256 against `data-version.json`, as well as the revision. Its stdout receipt is for private build verification; it is not an extra public file. The PDF names are `share/slucaj/<case-id>/brief.pdf`.

The installer API `install(root, out, site)` is registered through the existing `write_static_pages` wrapper after its unchanged `Pages.run` returns, without changing the shared build entrypoint. It checks the edition revision, exact static case roster, every existing route, PDF digest, single-file cap, exact CTA anchor and collision before any write. The static report adds separate `casePrintBriefFiles`, `casePrintBriefBytes`, `casePrintLinkBytes`, `casePrintTotalBytes` and `casePrintHeldCases`. The existing runtime-copy counts retain their original meanings, and the existing final recursive size budget and private-path checks include all generated PDF and HTML bytes. Each successful route changes only by adding one PDF CTA; held routes and all original page content remain unchanged. Synthetic partial static-writer roots without the stock release entrypoint retain their HTML-only contract; a full checkout must generate the briefs and propagate every failure. This is not an optional dependency skip.

The native test uses real PDFs and pypdf, verifies exactly two A4 media boxes for each eligible current case, literal mandatory text, source URLs/annotations, explicit omission counts, complete chronology-or-hold, native text positions, and negative controls. This is native PDF evidence, not browser print evidence.

The integrated test runs the stock static writer and the registered wrapper on independent prepared outputs, compares every pre-existing file and metric, and runs the unchanged final static election cleanup on both. Its recursive delta is exact; a focused static build is not a measurement of the entire public site.
