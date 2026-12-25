# Scripture Fights for Me

[Open the browser demo](https://yvlabs.github.io/fight-for-me/).

Choose a trial, open a scroll and read at your own pace. Each tap advances one word and brings down part of the tower. The last tap leaves the cross standing. Choose Listen to hear the passage instead. The text fades to yellow, and the scene follows playback.

## How it works

The demo runs entirely in the browser. It requests Bible text, publisher notices, recording details and verse times from the [YouVersion Platform](https://developers.youversion.com/api-usage). When available, Listen streams Max McLean’s recording of the NIV from YouVersion. No Bible text, recordings or playback URLs are bundled with the site.

The trial list and search run locally. The browser remembers explicitly starred trials and passages. The app keeps no reading history and includes no analytics. GitHub serves the site. YouVersion receives the passage and audio requests.

## Adding a scroll

Choose **Add** (the plus on a phone) on the trial list or in a castle. Type a new trial name or choose an existing one. Enter a reference such as John 3:16 or Psalm 23:1–3. Ranges must be within a single chapter. Short passages work best on phones. Longer custom passages can scroll. The form checks each verse against the [YouVersion verse index](https://developers.youversion.com/api-usage) because a passage request alone can return a partial range. A missing recording does not prevent reading.

The saved list contains only names and references in this browser profile. Anyone sharing that profile can see them. Choose **Add → My scrolls → Remove → Confirm** to remove one. Removing the last personal scroll from a new trial removes that trial. The built-in entries stay intact. New trials appear first, with new scrolls first within a trial.

## Saved items

Star a trial on its scroll page or star a specific passage in the reader. Open **Saved** at the top of the trial list to reopen or remove items. A passage save records the trial name, passage ID and selected version in this browser. It restores the version at the time of saving. The same passage can be saved separately under different trials. No reading progress, verse text or recording is stored.

## Reading and comparing versions

The two-second “Tap as you read and pray” prompt includes both fades while the passage loads. “Tap” pulses twice unless reduced motion is enabled. The first tap lights the first word. Each tap advances one word and damages the tower.

Use the version abbreviation beside the passage reference to swipe or drag through English versions. NIV, ASV, BSB and FBV appear first, with the remaining available versions in alphabetical order. The strip stays open at the bottom while you compare translations. The version choice lasts until reload unless restored from a saved passage. The overview stays in NIV. The picker checks the English catalog against the current app’s licensed list and marks missing books. Both apps returned the same 20 versions on December 19, 2026. The reader requests the current version metadata alongside each passage, displays the publisher notice when supplied and always links to the selected version on YouVersion. ASV and CPDV supplied no notice at the time of that check.

The reader checks [YouVersion recording coverage](https://developers.youversion.com/api/audio-bibles) and exact chapter timings in the background. The browser follows the API’s private HTTP caching limits. The local preview reuses the English recording list for up to one minute and the last twelve chapters’ metadata for up to five minutes. **Listen** appears only when a timed clip is available. Tapping the play icon or the reference starts streaming. NIV uses the existing Max McLean recording. Other translations require a matching YouVersion narration and complete timings for the selection. Changing translations or passages stops pending and active playback while preserving the scene.

The reference sits below the passage and the paddles flank Amen. The previous and next buttons use abbreviated book names and cycle through all passages in the current trial, including other pages and personal additions. Left and right arrow keys also work. Changing passages stops the old recording and keeps the current tower, daylight and any Amen transition intact. The back chevron returns to the page of the current reference.

The selected name moves from its row into the castle heading as the Bible divider rises. Navigation respects reduced motion. When supplied, the full recording notice opens in **Audio credits**. **Amen** disappears, clears the current highlight and completes the demolition and sunrise from the current frame. The page fades to white beneath the cross. The recording can continue, pause or play again without rebuilding the tower. Leaving the passage cancels the animation. Reduced motion goes directly to the final picture.

## Trial order

The December 18, 2026 order is an editorial estimate of interest. Sources measure different things. There is no common prevalence ranking for all 96 trials. Each built-in trial records its source, matched topic and available count or percentage in `interest` in [trials.json](site/trials.json).

1. Anxiety leads as an exact trial name among the [popular Bible App searches YouVersion highlighted in 2026](https://www.youversion.com/news/anxiety-hope-and-healing-youversion-reveals-what-the-world-is-searching-for-in-the-bible-this-year). YouVersion did not assign anxiety a numerical rank there.
2. [Gallup’s 2025 World Poll](https://www.gallup.com/405494/indicator-global-emotional-wellbeing.aspx) asked about experiences during much of the previous day. Worry (38%), stress (36%), physical pain (33%), sadness (26%) and anger (23%) follow in descending order. Pain is the closest trial to physical pain.
3. The other 90 entries descend by summed [OpenBible.info votes](https://a.openbible.info/data/topic-votes.txt) for passages under one topic per trial in the December 14 snapshot, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). We matched 83 labels exactly ignoring case. The seven proxies are caring for others, loss of a loved one, rest, self control, tough decisions, weary and widows. Older or broader topics can attract more votes. Votes measure engagement with suggested passages and cannot count people facing a trial.

## Deployment

Edit `site/` here and push or merge to `main`. Keep the repository private.
The [Pages workflow](https://github.com/yvlabs/yvlabs.github.io/actions/workflows/pages.yml)
checks this branch on a five-minute schedule. GitHub may delay the check.
No second push or running desktop is required. The host publishes only approved
browser files, skipping unchanged builds. Add new public paths to the host's
`.github/stage-game.py` before relying on them. Keep the browser key placeholder
in source. The host injects `YVP_DEMO_APP_KEY` during deployment.

Check the [live build fingerprint](https://yvlabs.github.io/fight-for-me/build.txt)
and verify the changed files on the [demo](https://yvlabs.github.io/fight-for-me/).
For rollback, revert the game change on `main`.

## Credits

The topic associations are a draft adapted from the [OpenBible.info Topical Bible](https://www.openbible.info/topics/) under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Topics and references were filtered, regrouped and relabeled. The 96 trials use 526 scrolls and 236 distinct passages. The Lust trial includes 1 Peter 2:11 as an editorial addition. When a range changes, `sourceId` preserves its provenance. The displayed passage, YouVersion link and audio boundaries use the current `id`. Read each passage in context.

[Cormorant Garamond](site/assets/CormorantGaramond-LICENSE.txt) and [Jersey 15](site/assets/Jersey15-LICENSE.txt) are included under the SIL Open Font License. Scripture and audio remain subject to the publishers’ terms. When supplied, the Bible notice accompanies the passage and the audio notice opens in one tap.

An independent, free, ad-free demo by Bibleinator Labs. Support and privacy questions can be sent to [Bibleinator Labs](mailto:biblelabs.dev@gmail.com).
