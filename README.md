# Scripture Fights for Me

The browser demo is prepared for GitHub Pages. Publication is pending.

Choose a trial, open a scroll and read at your own pace. Each tap advances one word and brings down part of the tower. The last tap leaves the cross standing. Choose Listen to hear the passage instead. The text fades to yellow, and the scene follows playback.

## How it works

The demo runs entirely in the browser. It requests NIV text, attribution, audio listings and verse times from the [YouVersion Platform](https://developers.youversion.com/api-usage). When available, Listen streams Max McLean’s recording of the NIV from YouVersion. No Bible text, recordings or playback URLs are bundled with the site.

The trial list and search run locally. The browser remembers dismissal of the reading tip. The app keeps no reading history and includes no analytics. GitHub serves the site. YouVersion receives the passage and audio requests.

## Deployment

GitHub Pages uses the workflow in this repository. It reads the repository secret `YVP_DEMO_APP_KEY` at build time and inserts the dedicated web app identifier into the deployed JavaScript. Visitors can see that value. Use only a YouVersion App Key intended for a browser app. A fork needs its own registration, licensed access to NIV and the selected audio recording, and GitHub Pages set to GitHub Actions.

## Credits

The topic associations are a draft adapted from the [OpenBible.info Topical Bible](https://www.openbible.info/topics/) under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Topics and references were filtered, regrouped and relabeled. The 96 trials use 525 scrolls and 235 distinct passages. When a range changes, `sourceId` preserves its provenance. The displayed passage, YouVersion link and audio boundaries use the current `id`. Read each passage in context.

[Cormorant Garamond](site/assets/CormorantGaramond-LICENSE.txt) and [Jersey 15](site/assets/Jersey15-LICENSE.txt) are included under the SIL Open Font License. Scripture and audio remain subject to the publishers’ terms. The reader displays their credits with each passage.

An independent, free, ad-free demo by Bibleinator Labs. Support and privacy questions can be sent to [Bibleinator Labs](mailto:biblelabs.dev@gmail.com).
