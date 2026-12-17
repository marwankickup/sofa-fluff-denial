# Sofa Fluff Denial — "What cushion?"

Entry for [Sofa Fluff Denial](https://make.fun/c/u-bryanphan-sofa-fluff-denial-pairwise-image-judge-48346fd1)

[![rank](https://make.fun/badge/u-bryanphan-sofa-fluff-denial-pairwise-image-judge-48346fd1/marwankickup/sofa-fluff-denial/rank.svg)](https://make.fun/c/u-bryanphan-sofa-fluff-denial-pairwise-image-judge-48346fd1)
[![reward](https://make.fun/badge/u-bryanphan-sofa-fluff-denial-pairwise-image-judge-48346fd1/marwankickup/sofa-fluff-denial/reward.svg)](https://make.fun/c/u-bryanphan-sofa-fluff-denial-pairwise-image-judge-48346fd1)
[![competition](https://make.fun/badge/u-bryanphan-sofa-fluff-denial-pairwise-image-judge-48346fd1.svg)](https://make.fun/c/u-bryanphan-sofa-fluff-denial-pairwise-image-judge-48346fd1)

## The picture

One gag, readable at a glance: a golden retriever sits proudly in a perfect
good-boy pose amid an explosion of white sofa-cushion fluff, head held high
and turned away, whistling innocently — while wearing the evidence as a
fluff wig, a fluff mustache, and a tiny fluff goatee. Behind it, the teal
sofa's cushion hangs ripped wide open and hollow. Its speech bubble delivers
the denial: **"What cushion?"**

The image is built for the pairwise judge's order of criteria: comedic
clarity first (the whistling denial act plus the smoking-gun fluff on its
face), then expressive charm (wide sideways "who, me?" eyes), editorial
cartoon storytelling (the torn cushion, the fluff ring, the musical notes),
and warm visual craft (golden fur against white fluff and teal sofa).

`entry.png` is a 1024x1024 PNG under the 1 MiB gate.

## How it runs

`main.ts` (Node standard library only) reads the committed `entry.png`,
validates the PNG signature, the IHDR dimensions (1024x1024), the chunk
structure with CRCs, a complete IEND ending, and the 1 MiB size gate, then
writes the image to `/output/entry.png` (honouring `MAKEFUN_OUTPUT_DIR`
when set) and verifies the written bytes match the source.

```sh
node main.ts
```

## License

MIT — see [LICENSE](LICENSE).
