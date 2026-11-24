# R5.10.14 — Customer window fit for TV

## What changed

The separate customer presentation window opens with a 16:9 content area so
sharing that window in Zoom gives the existing widescreen slides more of the TV.
Manager Controls stays separate. Its new **Fit TV window** button restores the
customer window to widescreen proportions after a manual resize, using its
current width where the available display allows.

The fit measures the browser's title and address bars, respects the monitor's
available work area and preserves a valid window position. A new window receives
one delayed fit after the browser's opening layout settles. Slide navigation,
live updates and reopening the same window do not continuously resize or refocus
it. An explicit fit does not restart the slide or its reveal sequence.

The projected view also hides an empty 38-pixel manufacturer strip left outside
the slide after the original engine moves the logo into its proper slide
position. A populated fallback strip remains available. The in-slide manufacturer
logo is preserved.

## Presentation preserved

The protected presentation master is unchanged. Slide wording, layouts, order,
animations, graphs, logos, footer and the existing bottom-right space for the
presenter's camera are retained. The whole slide scales proportionally, without
cropping, stretching or moving individual elements. The prior VIN, product,
customer-name, tax and Manager-first workflow improvements remain in place.

## Verification

- 88 focused regression checks passed with zero failures and zero skips against
  the actual native presentation source. Coverage includes first-open browser
  chrome settling, ultrawide and small displays, negative monitor origins,
  explicit fits, preserved slide nodes and reveal state, private controls, import
  standby, stale requests and refused browser resize requests.
- Actual Chrome first-launch verification produced a 1363 by 766 content area
  with a 1361.77 by 765.98 slide frame. The one-pixel rounding margin preserves
  the exact slide aspect ratio. No surrounding navy bands remained.
- The welcome and coverage slides retained the manufacturer logo, sample buyer
  and co-buyer names, full footer and original camera corner. Fitting while on
  the final coverage step left that step selected.
- The browser screenshots use synthetic sample customer names and show the
  unchanged presentation through the updated window framing.
- The protected source asset and all unrelated application modules are unchanged.

## Using the update

Refresh Manager Controls to load R5.10.14, then launch the customer presentation.
Continue sharing only the customer window in Zoom. If a manual resize or snap
makes it tall again, use **Fit TV window** in Manager Controls. If the browser
refuses to resize a maximized window, restore that window and click the button.

This fits the application's content area. Browser chrome and Zoom's own layout
remain outside the application's control. The user's physical ultrawide, Zoom
call and TV were not directly available for this verification.
