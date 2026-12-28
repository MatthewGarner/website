---
title: It couldn't hear the ringtone
slug: building-the-shifting-field
date: 2026-12-24
description: On making a nature site with AI, and what still needed a person.
type: essay
draft: true
---

%% HOW TO USE THIS DRAFT
Bullets are talking points: turn them into your own sentences, or delete them.
Boxes marked "Think about" are questions for you: delete each once answered.
Indented quotes are your own messages, as typed.
"Spare parts" at the end is a store cupboard: delete whatever is left before publishing.
Aim: 900 to 1,200 words. Other titles: "Twenty-seven minutes to bland", "A walk in a paper wood". %%

## The ringtone

- Claude chose the birdsong for the site by measuring each recording. It can't listen.
- For the Wren it picked a clip with somebody's phone going off in it.
- I noticed the ordinary way, by listening. A check then found a chime in the Curlew too.
- That is the whole project in six seconds: very quick, very capable, and in need of someone with ears.

![A spectrogram, with time across and pitch upwards. Dense upright strokes on the left are a Wren singing. On the right, level bars climb and fall like stairs: a phone melody.](images/shifting-field/wren-and-phone.jpg "A picture of a sound. On the left, a Wren. On the right, the neat steps of somebody's phone.")

<figure>
<audio controls preload="none" src="/images/shifting-field/wren-and-phone.mp3" aria-label="Six seconds of a Wren singing, then a phone ringing" style="display:block;width:100%"></audio>
<figcaption>Recording: Amanda Cogan Barber, <a href="https://www.inaturalist.org/observations/72378812">iNaturalist</a>, <a href="https://creativecommons.org/licenses/by-nc/4.0/">CC BY-NC</a>. Shortened and made louder.</figcaption>
</figure>

> [!nudge] Think about
> Where were you when you heard it, and what did you think it was at first? Play the clip before you write this: the labels on the picture came from its shape, and nobody has checked them by ear.

## Twenty-seven minutes

- What [The Shifting Field](https://nature.matthewgarner.me) is, in one line: a walk through Britain's wildlife, and how it has moved.
- 29 November, 11:14: I ask for open nature datasets. By 11:41 there is a working prototype. By 11:45 I have replied.

> "It looks bland"
>
> Me, four minutes later

- It was live at its own address about 31 hours after that first message.
- The site you see now took several more rounds, spread across 25 days.
- So making something was fast. Making something good was the rest of it.

![Two screenshots. Left, a pale page with a grey dotted map of Britain and boxes of text. Right, a paper wood at dawn with a Redwing on a branch and the title The Shifting Field.](images/shifting-field/first-version-and-now.jpg "The first version, 27 minutes in, and the site on 24 December.")

> [!nudge] Think about
> What did it feel like to direct this rather than build it? Where did you step away, and what did you come back to? What did you want when you sent that first message?

## Saying no

- The first bird I looked up was a Blue Tit.

> "I pulled out a bird I like (blue tit) and the map had nothing interesting to show me. It also falls into the trap of telling the story rather than SHOWING it."

- That led to the hand-drawn look, the old book illustrations, and a hunt for how *many* birds there are, not only where.
- The best-looking thing I turned down: Britain with hills made of Cuckoos. Claude argued for it.

> "The hills had no relation to birds and I didn't really FEEL the underlying story the data was telling me."

![Britain as layered paper hills, green in the north and orange in the south, with a Cuckoo beside it.](images/shifting-field/britain-as-hills.jpg "Handsome, but hills have nothing to do with birds. Dropped the day it was built.")

- Then pruning. Ten screens became six (seven now), even as four new groups of wildlife went in. See [[The gardening metaphor]].
- Every no led somewhere better. The ideas were cheap, so the choosing was the work.

> [!nudge] Think about
> Why the Blue Tit? Which data visualisation work shaped your eye for what was wrong? Is there a no you regret, or one where Claude was right?

## The map that was wrong

- I asked for the map of local birds to be "as effective, intuitive and useful as possible". That was a question about design.
- Looking at it afresh turned up an error. The live map ranked Whitethroats above Blackbirds around Maidstone.
- Real survey walks there meet about 2 Whitethroats and 13 Blackbirds.
- The model behind it was built to compare places for one bird. We had used it to compare one bird with another.
- The new map goes back to what volunteers counted.

![Left, Britain painted in thousands of coloured brush marks. Right, groups of small painted birds, with pale outlines where birds have gone.](images/shifting-field/birds-around-maidstone.jpg "What a spring morning's walk around Maidstone meets. The pale birds are missing since the 1990s.")

| Around Maidstone | 1990s | Now |
| --- | ---: | ---: |
| Starling | 53 | 14 |
| House Sparrow | 30 | 13 |
| Greenfinch | 7 | 1 |
| Swift | 6 | 1 |
| Blue Tit | 10 | 11 |
| Goldfinch | 3 | 6 |
| Jackdaw | 4 | 11 |

*Birds met on one spring morning's walk. Our estimates, from nearby Breeding Bird Survey walks.*

- The Blue Tit has barely changed. The bird I started with had nothing to show me, and around Maidstone that may be because it is doing fine.

> [!nudge] Think about
> Would you have spotted the Whitethroats? What does it say that a wrong map could look convincing? Swap Maidstone for somewhere you know if you would rather.

## Where I got my numbers from

- I once wrote that if you post a headline statistic, [[pet-peeves-1|I want to know where you got your numbers from]]. Fair's fair.

> "It must be ROBUST"
>
> Me, on day one

- Two early findings sounded great and were false. Both were withdrawn:
  - "43 native plants lost per Kent square" mostly measured how hard people had looked.
  - "Swifts arriving later" came from the habits of early eBird users.
- Every figure on the site is explained in a [public methods file](https://github.com/MatthewGarner/uk-nature-data/blob/main/METHODS.md), including the ones that were dropped.
- Some totals are estimates, and the site says which.

> [!nudge] Think about
> How did you decide what to trust when you couldn't check the code line by line? What would you tell someone else to check first?

## The people who walked

- None of this exists without volunteers. In 2025, 2,823 of them covered 4,058 squares for the Breeding Bird Survey, a record.[^bbs]
- Each gets a random square, so it may well be a dull one, and walks it on early mornings each spring.
- Judith Smith walked the same Wigan town-centre square every year until retiring from it.[^bbs]
- What they recorded: Starlings are down 85% since 1970.

<figure>
<video controls muted playsinline preload="none" width="1280" height="720" poster="/images/shifting-field/starlings-poster.jpg" aria-label="A large, dark flock of paper Starlings over a sunset shrinks between 1970 and 2024" style="display:block;width:100%;height:auto"><source src="/images/shifting-field/starlings-1970-to-2024.mp4" type="video/mp4"></video>
<figcaption>Each paper bird is 1,000 breeding Starlings: about 18 million in 1970, about 2.8 million in 2024. The 85% fall is official. The totals are our estimates, and the flock's movement is imagined. No sound.</figcaption>
</figure>

- My part took weeks. Theirs has taken decades.

> [!nudge] Think about
> Have you ever done a survey, or would you now? Is there someone you would like to thank by name?

[^bbs]: [Breeding Bird Survey report 2025](https://www.bto.org/sites/default/files/bto-jncc-rspb-breeding-bird-survey-report-2025.pdf), BTO, JNCC and RSPB.

## Back outside

> "this site should be relaxing and enriching like a walk in nature itself"
>
> Me, on day two

- Three weeks later, the site opened with an actual walk in a wood.
- What I notice on a walk now that I didn't in November.
- An invitation: go and look, then go outside. A light link to [[I'll stay home thanks]] would fit here.

![Four tall slices of a paper wood: bluebells in May, butterflies in July, toadstools and turning leaves in October, bare trees and two Redwings in January.](images/shifting-field/wood-through-the-year.jpg "The same path in May, July, October and January.")

> [!nudge] Think about
> Has it changed what you notice on a walk? One real example, with a place and a bird, would end this better than any summary.

## Credits

Bird figures are drawn from the BTO/JNCC/RSPB [Breeding Bird Survey, 1994 to 2024](https://doi.org/10.5281/zenodo.18598453), [CC BY-NC](https://creativecommons.org/licenses/by-nc/4.0/). Starling figures are estimated from Defra, Breeding Bird Survey and APEP 4 data. The timing of the wood comes from the BSBI Plant Atlas 2020, eBird, iNaturalist and GBIF. The illustrations are from 19th and early 20th century books, free to use.

## Spare parts (delete before publishing)

### More of your own words

> "I really want the feel of nature to come through and the characters and noises of the birds"

> "I'm wary of making the site too overwhelming"

> "'of 100 suitable squares' doesn't mean anything to me"

> "I'm wondering how 'worth it' it is"

That last one was about a postcode feature. It was removed after a count showed nothing went missing in 79% of areas.

> "I LOVE this. Exactly what I was picturing!"

On the "Want to help?" garden, after three earlier endings were turned down.

### How it went

| When | What happened |
| --- | --- |
| 29 Nov, 11:14 | First message, asking for open nature datasets |
| 29 Nov, 11:41 | First prototype, "The Living Grid" |
| 29 Nov, 11:45 | "It looks bland" |
| 29 Nov, 11:57 | Second version, renamed The Shifting Field |
| 29 Nov, 13:56 | Nine sound and character sketches |
| 30 Nov, about 18:10 | Live at nature.matthewgarner.me |
| 4 Dec | Faster loading, a page for each bird, an audit of every number |
| 23 Dec | New wildlife groups, the paper scenes, the new bird map and the ending |

### Findings, and what kind of number each one is

| Finding | Kind of number |
| --- | --- |
| UK Starlings down 85% since 1970 | Official trend |
| About 18 million Starlings in 1970, 2.8 million in 2024 | Our estimate |
| Red Kites: about 600 in 1995, 17,000 in 2024 | Our estimate; 1995 is uncertain |
| Cuckoos down 70% in England, up 68% in Scotland, 1995 to 2024 | Official trends |
| Chiffchaffs arrive about 4.7 days earlier per 1 °C of extra spring warmth | Our estimate; range 2.7 to 9.7 days |

### Size of the thing

Counted on the evening of 23 December. Refresh before using any.

| What | Count |
| --- | ---: |
| Birds with maps | 287 |
| Birds with a song recording | 59 |
| Old illustrations with a recorded source | 225 |
| Pull requests opened | 23 |
| Messages and comments from me | at least 100 |

### One more picture

![A sunlit wood cut from layered paper, with a Cuckoo on a branch, bluebells and butterflies beside a winding path.](images/shifting-field/wood-in-may.jpg "The paper wood in May. The site opens here, on today's date.")
