# Darwin screenshot import comparison

This folder contains one fictional 1440 × 900 Darwin-style image, the expected fields, and the transformations used in the v48/v49 comparison. The picture is synthetic. Use the isolated test site and fictional data for these checks.

## Recreate the images

With Python 3 and Pillow installed, run from this directory:

```sh
python3 make-fixtures.py /tmp/vinoryx-synthetic-inputs
```

The script emits PNGs, one JPEG, and `cases.json`. Left and right placement use a 30-pixel margin. Vertical centering uses integer pixels. The two otherwise identical 3440 × 1440 examples differ in PNG compression. The larger PNG measured 14,866,915 bytes in the recorded environment. The largest dataset lives in the generated directory only. Encoder versions can change compressed file sizes.

## Exercise native Manager import

Use a fresh Chromium profile and an unused localhost port. Supply stand-alone, authorized Manager HTML documents already composed for the versions being compared, using fictional accounts. These large, protected native documents are deliberately omitted from the repository. The harness requires the Manager's own JavaScript variables. An HTML snapshot of a sign-in or rendered page will not work.

```sh
python3 prepare-browser.py /tmp/vinoryx-ocr-review \
  --candidate /path/to/candidate-manager.html \
  --baseline /path/to/v48-manager.html
python3 -m http.server 4883 --bind 127.0.0.1 --directory /tmp/vinoryx-ocr-review
```

The destination must be new or empty and outside the repository. The server binds to loopback. Use it only for local development. Generated Manager documents must never be included in a site deployment.

1. Open `http://127.0.0.1:4883/?build=baseline` and select **Run selected fixtures**. The test binds the baseline to the same pinned engine and model as the candidate for an isolated parser comparison.
2. Open `http://127.0.0.1:4883/?build=candidate&cold` and run it. The candidate uses its own unmodified engine loader. The test clears its model cache at the start of this run. Later images in the same run can reuse that cache. A service worker records the OCR asset URLs it observes. It does not intercept responses. A fresh browser profile also avoids pre-existing HTTP cache entries.
3. To run a subset, append `&cases=hd,wide,wide1140`. Each fixture uses a fresh frame and isolated in-memory local/session storage. The JPEG goes through the image file input. The other cases use a synthetic browser paste event with an actual image File. The app decodes each image and runs its OCR engine. A physical keyboard, OS clipboard permission or dealership monitor requires an additional device test.
4. Copy the output JSON lines from each run into its own local file and score them:

```sh
node score.mjs /tmp/baseline.jsonl /tmp/candidate.jsonl
```

## Read the result

The 22 expectations cover identity, finance and two independently priced products. The store number and region are expected results of matching the printed dealership name through the Store Ledger; they do not appear as printed fields. Product fields use the printed row order. A visible-field hit requires equality with the known value after converting both numbers/strings to text. Currency precision is preserved in the expected amounts. A blank is counted as missed, while an accepted conflicting value is counted as wrong. Also inspect run status, clean initial state, extra product rows, timeouts and errors.

The full-width finance/products crop has 12 expected visible fields. Ten buyer, vehicle, deal and store identifiers are outside the image and should remain empty. The narrow table crop additionally truncates both monthly amounts, leaving 10 usable values. The unreadable image is downsampled to 192 × 108, blurred and enlarged. Its 22 expected outputs are withheld; any committed nonblank field is a failure. A deliberate OCR rejection with empty fields is an acceptable unreadable result. Timeouts and crashes are inconclusive even if no fields were written.

These simulated pixel layouts cover selected zoom and window-size cases. They cannot establish OCR accuracy across the full range of dealership Darwin layouts or physical workstation policies.

## Reproduce overnight OCR reliability checks

Use `prepare-browser.py` with the v49 native document as `--baseline` and the new native document as `--candidate`. The localhost-only sequence runner uses each document’s own engine. It isolates all saved fictional data in memory and expands the owner Worker’s account marker for a fictional test account. It opens the normal Manager control and sends image inputs to its Paste event or Choose File control.

* `/sequence.html?build=baseline&mode=same` and `?build=candidate&mode=same` run the 12 cases in the saved order in one Manager. The native New deal button must advance the deal epoch between cases.
* `?build=candidate&mode=fresh` opens a fresh Manager for each fixture. `?build=candidate&mode=fresh&cases=wideLarge` runs the 14,866,915-byte image alone.
* `?build=candidate&mode=events` repeats the full screenshot, supplements it with the same deal's product table, then starts a new deal while OCR runs. The test accepts native “same deal” prompts only for this predefined fictional sequence. Inspect that stale work leaves the new record empty.
* Each result contains the fixture dimensions, declared panel scale and placement from `cases.json`, method, elapsed time, observed fields, native transaction events and available timing diagnostics. The run uses simulated paste events except the JPEG file-input case. Physical monitor diagonals and the real browser zoom are unknown; panel scale is specified by the generator. Export the visible JSON lines to the same `score.mjs` scorer. Score event permutations by retention, duplicate product counts and stale writes, not independent fresh-field accuracy.

Open `/forced-stall.html` for the deterministic worker recovery rehearsal. It seeds the known deal, deliberately holds one recognition result while the real watchdog runs, releases a late result, and retries the identical PNG. The optional `?clock=fast` uses an accelerated injected clock and must be labelled separately. The page reports verified data retention, native recovery messages, timing, worker cleanup and retry results.
