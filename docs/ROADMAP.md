# Coordinated development roadmap

This is the owner's priority order, not a claim that the items are complete.
Preserve the existing prompts and completed work; combine overlapping
requirements rather than repeating phases. Functionality, financial accuracy
and stability come before visual polish.

1. **Darwin import and intelligent validation**: restore fast, three-click deal
   processing with direct correction in the existing Manager fields. Preserve
   capture provenance, base and total quotes, Sell Price versus Daily, $0
   versus missing, real selections, deal identity and multi-screenshot merges.
   Test multiple dimensions, crop/zoom/blur, repeated imports and the reported
   tenth-import stall where its fixture is available.
2. **Customer presentation and menu**: preserve the approved Group 1 design,
   slide sequence, paired coverage animations, package lanes and camera-safe
   area. Restore original assets from authorized sources; do not substitute
   generic artwork or claim parity without verification.
3. **Authentication and deal storage**: implement real server-side owner and
   member authorization, private deal isolation and durable save/recall.
   Test revocation, conflicts, backup and restore with fictional data in a
   separate environment; preserve captured amounts and provenance.
4. **Independent hosting**: build the recovered application reproducibly,
   establish protected Vercel staging in the existing project and verify it
   independently of Codespaces. The intended VINORYX.APP routes are `/`,
   `/app`, `/admin`, `/queue` and `/login`; they are not yet operational.
5. **Owner Admin Hub and releases**: restore owner-only membership, version
   selection, approval and rollback. A code rollback and a data restore are
   separate operations; production promotion requires explicit owner approval.
6. **Queue Alert**: maintain continuous monitoring through imports,
   navigation and presentations, including minimize/restore and independent
   PC/phone outputs. Separate synthetic checks from physical device testing.
7. **Design, performance and usability**: retain the staff satin/carbon/blue
   theme, distinct customer presentation, readable layouts and existing
   controls; improve polish without disrupting the preceding workflows.

Native Site v49 recovery remains a separate outstanding dependency, not a
reason to stop safe independent development. The R5.10.30-rc.7 export is
historical reference only; do not relabel it v49 or deploy unreviewed private
content. Keep production, live accounts and data unchanged. See
`FEATURES_AND_TESTS.md` and `WORK_LOG.md` for measured status and limitations.
