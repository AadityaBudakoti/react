/**
 * Photo credits for the gallery's stock photos (one entry per file; CREDITS.md has the same list).
 * Every photo is from Pexels under the Pexels License. `photographer` is the name recorded in the
 * photo file (EXIF "Artist"); null where the file carries none (the Pexels page shows it).
 */
export interface PhotoCredit {
  /** File name in this folder. */
  file: string;
  /** Pexels photo id. */
  id: number;
  /** The photo's page on Pexels. */
  url: string;
  /** Photographer, as recorded in the photo file; null if not recorded. */
  photographer: string | null;
  /** What the photo shows (used as alt text). */
  alt: string;
  /** Where it appears in the gallery. */
  where: string;
}

export const PEXELS_URL = "https://www.pexels.com";
export const PEXELS_LICENSE_URL = "https://www.pexels.com/license/";

export const photoCredits: PhotoCredit[] = [
  {file: "shop-milk.webp", id: 1675976, url: "https://www.pexels.com/photo/photo-of-glass-of-milk-on-table-1675976/", photographer: "Farida Romero", alt: "A glass of milk with a striped straw on a wooden table", where: "Shop: product milk"},
  {file: "shop-bread.webp", id: 166021, url: "https://www.pexels.com/photo/wheat-bread-slices-166021/", photographer: null, alt: "Slices of whole wheat bread on a white surface", where: "Shop: product bread"},
  {file: "shop-bananas.webp", id: 2238316, url: "https://www.pexels.com/photo/yellow-banana-fruits-2238316/", photographer: "JIBAROFOTO", alt: "A bunch of ripe bananas on a wooden crate", where: "Shop: product bananas"},
  {file: "shop-eggs.webp", id: 6495847, url: "https://www.pexels.com/photo/brown-eggs-on-white-textile-6495847/", photographer: null, alt: "Brown eggs in an open paper carton", where: "Shop: product eggs"},
  {file: "shop-curd.webp", id: 10809259, url: "https://www.pexels.com/photo/white-ceramic-bowl-filled-with-yogurt-10809259/", photographer: null, alt: "A bowl of fresh curd on a blue cloth", where: "Shop: product curd"},
  {file: "shop-tomato.webp", id: 10112127, url: "https://www.pexels.com/photo/pile-of-fresh-tomatoes-10112127/", photographer: "Engin Akyurt", alt: "A pile of ripe red tomatoes", where: "Shop: product tomato"},
  {file: "shop-chips.webp", id: 8023869, url: "https://www.pexels.com/photo/potato-chips-in-a-bowl-and-glass-of-juice-8023869/", photographer: null, alt: "Ridged potato chips in a bowl", where: "Shop: product chips"},
  {file: "shop-juice.webp", id: 15560947, url: "https://www.pexels.com/photo/close-up-of-fresh-orange-juice-in-a-glass-and-oranges-lying-on-white-surface-15560947/", photographer: "Pablo de Haro", alt: "A glass of orange juice beside fresh oranges", where: "Shop: product juice"},
  {file: "shop-apple.webp", id: 10899598, url: "https://www.pexels.com/photo/red-apples-in-close-up-photography-10899598/", photographer: "Engin Akyurt", alt: "A heap of red apples", where: "Shop: product apple"},
  {file: "shop-soap.webp", id: 14017553, url: "https://www.pexels.com/photo/organic-handmade-soap-bars-14017553/", photographer: "Luis Quintero", alt: "Handmade green and white soap bars on brown paper", where: "Shop: product soap"},
  {file: "shop-sneaker.webp", id: 4296075, url: "https://www.pexels.com/photo/a-white-low-cut-sneakers-4296075/", photographer: null, alt: "A pair of white canvas sneakers on a colourful background", where: "Shop: product sneaker"},
  {file: "shop-tee.webp", id: 12039633, url: "https://www.pexels.com/photo/white-t-shirt-on-white-surface-12039633/", photographer: null, alt: "A plain white crew-neck T-shirt on a light grey background", where: "Shop: product tee"},
  {file: "shop-dress.webp", id: 19895956, url: "https://www.pexels.com/photo/red-dress-on-hanger-19895956/", photographer: "VERFE", alt: "A red dress with a ruffled hem on a wooden hanger", where: "Shop: product dress"},
  {file: "shop-headphones.webp", id: 7772547, url: "https://www.pexels.com/photo/modern-headphones-on-white-background-7772547/", photographer: null, alt: "Black over-ear headphones on a white surface", where: "Shop: product headphones"},
  {file: "shop-phone.webp", id: 6373126, url: "https://www.pexels.com/photo/a-smartphone-with-blank-screen-on-white-surface-6373126/", photographer: null, alt: "A smartphone with a colourful gradient on its screen, on a light grey surface", where: "Shop: product phone"},
  {file: "shop-backpack.webp", id: 3731256, url: "https://www.pexels.com/photo/person-holding-black-backpack-3731256/", photographer: "Luis Quintero", alt: "A black backpack held up by its top handle", where: "Shop: product backpack"},
  {file: "shop-serum.webp", id: 30229022, url: "https://www.pexels.com/photo/minimalist-skincare-dropper-bottle-on-ceramic-surface-30229022/", photographer: null, alt: "An amber serum bottle and its dropper on a white stone, in warm sunlight", where: "Shop: product serum"},
  {file: "shop-lipstick.webp", id: 6739657, url: "https://www.pexels.com/photo/red-lipstick-on-black-background-6739657/", photographer: "Christiane Baur", alt: "A red lipstick on a black background", where: "Shop: product lipstick"},
  {file: "cat-dairy.webp", id: 5652184, url: "https://www.pexels.com/photo/bottle-of-milk-5652184/", photographer: "jay chan", alt: "A bottle of milk on a wooden table", where: "Shop: category tile dairy"},
  {file: "cat-fruit.webp", id: 6707512, url: "https://www.pexels.com/photo/assorted-fruits-on-brown-woven-basket-6707512/", photographer: "Ludmila Nilava", alt: "A basket of mixed fruit on a checked cloth", where: "Shop: category tile fruit"},
  {file: "cat-veg.webp", id: 175415, url: "https://www.pexels.com/photo/vegetables-table-harvest-wooden-175415/", photographer: "Markus Spiske", alt: "A wooden basket of onions and carrots", where: "Shop: category tile veg"},
  {file: "cat-snacks.webp", id: 9832636, url: "https://www.pexels.com/photo/wooden-bowl-of-murukku-9832636/", photographer: "SACHIN", alt: "A wooden bowl of crunchy murukku with a glass of tea", where: "Shop: category tile snacks"},
  {file: "cat-drinks.webp", id: 18679302, url: "https://www.pexels.com/photo/orange-juice-in-glass-with-fresh-oranges-18679302/", photographer: "Miguel Talledo", alt: "A glass of orange juice with halved oranges", where: "Shop: category tile drinks"},
  {file: "cat-bakery.webp", id: 1775043, url: "https://www.pexels.com/photo/sliced-bread-on-gray-surface-1775043/", photographer: null, alt: "A sliced loaf of bread with scattered oats", where: "Shop: category tile bakery"},
  {file: "cat-care.webp", id: 3940337, url: "https://www.pexels.com/photo/brown-and-green-soap-bars-3940337/", photographer: null, alt: "Two bars of natural soap on a grey surface", where: "Shop: category tile care"},
  {file: "cat-beauty.webp", id: 7256131, url: "https://www.pexels.com/photo/powders-against-a-purple-backgrounds-7256131/", photographer: "Iaroslav Danylchenko", alt: "Pans of eyeshadow in soft pink tones on lilac", where: "Shop: category tile beauty"},
  {file: "social-lake.webp", id: 39965223, url: "https://www.pexels.com/photo/serene-mountain-reflection-at-sunrise-39965223/", photographer: "Adem Albayrak", alt: "Snow-streaked hills reflected in a still lake under a clear sky", where: "Social: feed post"},
  {file: "social-sea-sunset.webp", id: 12376914, url: "https://www.pexels.com/photo/a-view-of-the-golden-hour-over-the-sea-12376914/", photographer: "Serg Alesenko", alt: "A low orange sun setting over a calm sea", where: "Social: feed post"},
  {file: "social-pink-clouds.webp", id: 19887101, url: "https://www.pexels.com/photo/a-pink-cloud-is-seen-over-mountains-19887101/", photographer: "LEVENT", alt: "Soft pink clouds above a line of distant hills", where: "Social: feed post"},
  {file: "social-dusk.webp", id: 16268672, url: "https://www.pexels.com/photo/pink-sunset-sky-over-the-silhouetted-mountains-16268672/", photographer: null, alt: "A purple night sky over dark mountain ridges", where: "Social: feed post"},
  {file: "social-stool.webp", id: 36085626, url: "https://www.pexels.com/photo/minimalist-wooden-stool-on-white-background-36085626/", photographer: null, alt: "A light wooden stool against a pale wall", where: "Social: feed post"},
  {file: "social-valley.webp", id: 27430354, url: "https://www.pexels.com/photo/a-winding-road-in-the-mountains-with-a-river-running-through-it-27430354/", photographer: null, alt: "A green valley with a stream and a road along the hillside", where: "Social: feed post"},
  {file: "social-sketches.webp", id: 1111692, url: "https://www.pexels.com/photo/seat-sketch-paper-on-table-1111692/", photographer: null, alt: "Pencil sketches of a chair on paper, with two pens", where: "Social: feed post"},
  {file: "social-watercolours.webp", id: 9139307, url: "https://www.pexels.com/photo/pink-flower-painting-9139307/", photographer: null, alt: "A pink floral watercolour painting on white paper", where: "Social: feed post"},
  {file: "social-paints.webp", id: 29233749, url: "https://www.pexels.com/photo/creative-watercolor-painting-of-flowers-on-desk-29233749/", photographer: null, alt: "A watercolour tulip being painted with a fine brush", where: "Social: feed post"},
  {file: "grid-chai.webp", id: 11413997, url: "https://www.pexels.com/photo/tea-on-clay-cups-11413997/", photographer: null, alt: "Hands raising clay cups of chai", where: "Social: profile grid"},
  {file: "grid-chai-tray.webp", id: 36662612, url: "https://www.pexels.com/photo/traditional-clay-cup-masala-chai-street-vendor-36662612/", photographer: null, alt: "Clay cups of masala chai on a tray", where: "Social: profile grid"},
  {file: "grid-thali.webp", id: 36885763, url: "https://www.pexels.com/photo/traditional-indian-thali-with-various-dishes-36885763/", photographer: null, alt: "An Indian thali with rice, dal, puri and curries", where: "Social: profile grid"},
  {file: "grid-pav.webp", id: 17223837, url: "https://www.pexels.com/photo/top-view-of-a-meal-on-a-tray-17223837/", photographer: null, alt: "A steel plate of misal pav with sides", where: "Social: profile grid"},
  {file: "grid-tea-hills.webp", id: 34575129, url: "https://www.pexels.com/photo/misty-green-hills-landscape-at-dawn-34575129/", photographer: "AMA JOURNEY", alt: "Misty tea-garden hills with a few trees", where: "Social: profile grid"},
  {file: "grid-tea-garden.webp", id: 30121290, url: "https://www.pexels.com/photo/scenic-tea-plantation-hills-in-munnar-30121290/", photographer: null, alt: "Bright green tea plantation under a blue sky", where: "Social: profile grid"},
  {file: "grid-river.webp", id: 38236787, url: "https://www.pexels.com/photo/serene-view-of-ganges-river-in-rishikesh-38236787/", photographer: null, alt: "A turquoise river winding between hills", where: "Social: profile grid"},
  {file: "grid-river-dusk.webp", id: 38044214, url: "https://www.pexels.com/photo/serene-riverside-view-of-rishikesh-at-sunset-38044214/", photographer: null, alt: "A river valley at dusk with hazy mountains", where: "Social: profile grid"},
  {file: "grid-palms.webp", id: 32262468, url: "https://www.pexels.com/photo/aerial-view-of-tropical-beach-with-palm-trees-32262468/", photographer: null, alt: "Palm trees above a sandy beach and sea", where: "Social: profile grid"},
  {file: "grid-boats.webp", id: 18050206, url: "https://www.pexels.com/photo/palm-trees-and-boats-on-a-sandy-beach-18050206/", photographer: null, alt: "Fishing boats pulled up on a beach under palm trees", where: "Social: profile grid"},
  {file: "grid-skyline.webp", id: 5414582, url: "https://www.pexels.com/photo/a-city-buildings-with-lights-at-night-5414582/", photographer: null, alt: "A city skyline at night reflected in water", where: "Social: profile grid"},
  {file: "grid-rooftops.webp", id: 14845309, url: "https://www.pexels.com/photo/aerial-view-of-illuminated-buildings-in-city-at-sunset-14845309/", photographer: null, alt: "City rooftops under a blue and pink evening sky", where: "Social: profile grid"},
  {file: "grid-peaks.webp", id: 38385122, url: "https://www.pexels.com/photo/snow-covered-peaks-in-manali-india-38385122/", photographer: null, alt: "Snow-covered mountain peaks with clouds", where: "Social: profile grid"},
  {file: "grid-golden-peak.webp", id: 36966952, url: "https://www.pexels.com/photo/dhauladhar-mountains-at-sunrise-dharamshala-view-36966952/", photographer: null, alt: "A mountain range lit gold at sunrise", where: "Social: profile grid"},
  {file: "grid-misty.webp", id: 26743156, url: "https://www.pexels.com/photo/dense-forest-on-hills-26743156/", photographer: null, alt: "Layers of forested hills with low clouds", where: "Social: profile grid"},
  {file: "reel-waterfall.webp", id: 13376898, url: "https://www.pexels.com/photo/green-mountains-under-thick-fog-13376898/", photographer: null, alt: "A waterfall in a green valley under mist", where: "Social: reel cover"},
  {file: "reel-palms.webp", id: 35916766, url: "https://www.pexels.com/photo/scenic-palm-lined-coastline-in-goa-india-35916766/", photographer: null, alt: "Tall palm trees leaning over the sea", where: "Social: reel cover"},
  {file: "reel-tower.webp", id: 12826230, url: "https://www.pexels.com/photo/apartment-buildings-in-a-city-in-india-12826230/", photographer: null, alt: "A lit-up tower block and a busy road at night", where: "Social: reel cover"},
  {file: "reel-city-lights.webp", id: 18048286, url: "https://www.pexels.com/photo/cityscape-of-mumbai-at-night-18048286/", photographer: null, alt: "City lights spreading to the horizon at night", where: "Social: reel cover"},
  {file: "reel-orange-clouds.webp", id: 7521980, url: "https://www.pexels.com/photo/sunset-sky-with-clouds-over-mountains-7521980/", photographer: "BC", alt: "Orange clouds over a dark horizon at sunset", where: "Social: reel cover"},
  {file: "reel-pink-sky.webp", id: 13639243, url: "https://www.pexels.com/photo/pink-sky-over-mountains-13639243/", photographer: null, alt: "A pink sky over snowy mountains and a lone tree", where: "Social: reel cover"},
  {file: "reel-coffee.webp", id: 20359824, url: "https://www.pexels.com/photo/white-cup-of-coffee-on-a-wooden-table-20359824/", photographer: null, alt: "A cup of coffee in a patch of sunlight", where: "Social: reel cover"},
  {file: "reel-ukulele.webp", id: 13095270, url: "https://www.pexels.com/photo/acoustic-guitar-leaning-against-the-wall-in-sunlight-13095270/", photographer: null, alt: "A ukulele resting on a cushioned chair by a white wall", where: "Social: reel cover"},
  {file: "reel-plant.webp", id: 10894355, url: "https://www.pexels.com/photo/monstera-plant-standing-on-windowsill-10894355/", photographer: "LUXXCREATIVE.COM", alt: "A potted plant on a bright windowsill", where: "Social: reel cover"},
  {file: "story-lake-dawn.webp", id: 2878019, url: "https://www.pexels.com/photo/scenic-photo-of-lake-during-dawn-2878019/", photographer: null, alt: "A lake at dawn reflecting a pink sky", where: "Social: story"},
  {file: "story-coffee.webp", id: 1566308, url: "https://www.pexels.com/photo/close-up-photo-of-white-teacup-1566308/", photographer: "Jubair Bin Iqbal", alt: "A white cup of coffee on a wooden table", where: "Social: story"},
  {file: "story-mist.webp", id: 34575129, url: "https://www.pexels.com/photo/misty-green-hills-landscape-at-dawn-34575129/", photographer: "AMA JOURNEY", alt: "Hills in mist with a few trees", where: "Social: story"},
  {file: "story-sketch.webp", id: 29233749, url: "https://www.pexels.com/photo/creative-watercolor-painting-of-flowers-on-desk-29233749/", photographer: null, alt: "A watercolour tulip being painted", where: "Social: story"},
  {file: "story-paints.webp", id: 9139307, url: "https://www.pexels.com/photo/pink-flower-painting-9139307/", photographer: null, alt: "A finished pink floral watercolour", where: "Social: story"},
  {file: "story-city-night.webp", id: 23534117, url: "https://www.pexels.com/photo/illuminated-skyscrapers-by-the-river-at-night-23534117/", photographer: null, alt: "City lights reflected in water at night", where: "Social: story"},
  {file: "story-stool-street.webp", id: 17565342, url: "https://www.pexels.com/photo/single-wooden-stool-17565342/", photographer: null, alt: "A wooden stool standing on a pavement", where: "Social: story"},
  {file: "story-stool.webp", id: 36085626, url: "https://www.pexels.com/photo/minimalist-wooden-stool-on-white-background-36085626/", photographer: null, alt: "A finished light wooden stool", where: "Social: story"},
  {file: "story-beach.webp", id: 35916766, url: "https://www.pexels.com/photo/scenic-palm-lined-coastline-in-goa-india-35916766/", photographer: null, alt: "Palm trees and the sea on a bright day", where: "Social: story"},
  {file: "reelv-valley.webp", id: 13376898, url: "https://www.pexels.com/photo/green-mountains-under-thick-fog-13376898/", photographer: null, alt: "A waterfall in a misty green valley", where: "Social: reel"},
  {file: "reelv-rooftop.webp", id: 14845309, url: "https://www.pexels.com/photo/aerial-view-of-illuminated-buildings-in-city-at-sunset-14845309/", photographer: null, alt: "City rooftops at dusk", where: "Social: reel"},
  {file: "reelv-stool.webp", id: 17565342, url: "https://www.pexels.com/photo/single-wooden-stool-17565342/", photographer: null, alt: "A finished oak stool standing on a pavement by a green railing", where: "Social: reel"},
  {file: "dating-dog.webp", id: 9313626, url: "https://www.pexels.com/photo/a-cute-puppy-sitting-on-the-lawn-9313626/", photographer: "thirdman94", alt: "A black puppy sitting on the grass", where: "Dating: interest photo"},
  {file: "dating-coffee.webp", id: 22129725, url: "https://www.pexels.com/photo/cup-of-coffee-on-a-wooden-table-22129725/", photographer: "Renata Meneses", alt: "A cup of coffee on a wooden table", where: "Dating: interest photo"},
  {file: "dating-plate.webp", id: 32797056, url: "https://www.pexels.com/photo/traditional-indian-vegetarian-thali-meal-32797056/", photographer: null, alt: "A thali with rice, dal, curries and roti", where: "Dating: interest photo"},
  {file: "dating-mountains.webp", id: 36966952, url: "https://www.pexels.com/photo/dhauladhar-mountains-at-sunrise-dharamshala-view-36966952/", photographer: null, alt: "A mountain range lit gold at sunrise under a dark sky", where: "Dating: interest photo"},
  {file: "dating-guitar.webp", id: 13095270, url: "https://www.pexels.com/photo/acoustic-guitar-leaning-against-the-wall-in-sunlight-13095270/", photographer: null, alt: "A ukulele resting on a cushioned chair", where: "Dating: interest photo"},
  {file: "dating-plant.webp", id: 12014192, url: "https://www.pexels.com/photo/monstera-plant-in-white-ceramic-pot-12014192/", photographer: "Laura Spina", alt: "A monstera in a pot by a window", where: "Dating: interest photo"},
];

/** Alt text for a photo by name (file name without `.webp`). */
export const photoAlt = (name: string): string => photoCredits.find((c) => c.file === `${name}.webp`)?.alt ?? "";
