import {
  Amphora,
  Bean,
  Flame,
  Citrus,
  Coffee,
  Cookie,
  CupSoda,
  Droplets,
  FlameKindling,
  Flower2,
  Lamp,
  Leaf,
  type LucideIcon,
  Nut,
  WashingMachine,
  Soup,
  Sprout,
  Utensils,
  Wheat,
} from "lucide-react";

export const categories = [
  { name: "Pantry", icon: Wheat, hue: 70 },
  { name: "Drinks", icon: Coffee, hue: 230 },
  { name: "Kitchen", icon: Utensils, hue: 150 },
  { name: "Home", icon: Lamp, hue: 320 },
] as const satisfies { name: string; icon: LucideIcon; hue: number }[];

export const vendors = [
  {
    name: "Northwind Goods",
    slogan: "Everyday staples, done well",
    story:
      "Northwind Goods started as a market stall with three jars of honey. Today it works with a handful of small growers and packs everything in one kitchen by the harbor.",
    tags: ["Organic", "Local"],
    icon: Sprout,
    hue: 130,
  },
  {
    name: "Harbor & Co",
    slogan: "Small-batch drinks and home goods",
    story:
      "Two friends, one roaster and a lot of samples. Harbor & Co makes short runs of drinks and candles, and stops making what they would not buy themselves.",
    tags: ["Handmade", "Small batch"],
    icon: Droplets,
    hue: 250,
  },
  {
    name: "Fern & Field",
    slogan: "Useful things for the kitchen and table",
    story:
      "Fern & Field designs plain kitchen tools and textiles that are meant to be repaired, not replaced. Everything is made by workshops they visit every year.",
    tags: ["Repairable", "Natural materials"],
    icon: Leaf,
    hue: 160,
  },
] as const;

type ProductDefinition = {
  name: string;
  category: (typeof categories)[number]["name"];
  vendor: (typeof vendors)[number]["name"];
  icon: LucideIcon;
  hue: number;
  /** Cost and sales price in cents. */
  prices: [cost: number, sales: number];
  stock: number;
  headline: string;
  description: string;
  featured?: boolean;
  tags?: ("New" | "Bestseller" | "Limited")[];
  purchaseLimit?: number;
};

// The stock levels cover what the store has to handle: plenty, a few, the last
// one and none.
export const products: ProductDefinition[] = [
  {
    name: "Wildflower Honey",
    category: "Pantry",
    vendor: "Northwind Goods",
    icon: Flower2,
    hue: 80,
    prices: [550, 1190],
    stock: 40,
    featured: true,
    tags: ["Bestseller"],
    headline: "Raw honey from meadows that are left alone until August",
    description:
      "A soft, floral honey that sets slowly and tastes a little different every summer. It is strained, never heated.\n\n- 450 g glass jar\n- Ingredients: honey\n- Good with yogurt, hard cheese and black tea",
  },
  {
    name: "Rolled Oats",
    category: "Pantry",
    vendor: "Northwind Goods",
    icon: Wheat,
    hue: 75,
    prices: [240, 490],
    stock: 120,
    headline: "Thick flakes that keep their bite",
    description:
      "Whole oats rolled thick, for porridge with some texture and granola that stays crunchy.\n\n- 1 kg paper bag\n- Ingredients: whole grain oats\n- Contains gluten",
  },
  {
    name: "Sea Salt Flakes",
    category: "Pantry",
    vendor: "Northwind Goods",
    icon: Soup,
    hue: 220,
    prices: [180, 550],
    stock: 80,
    tags: ["Bestseller"],
    headline: "Light, crisp flakes for finishing",
    description:
      "Sea water, evaporated slowly over low heat. The flakes are thin enough to crush between your fingers.\n\n- 125 g box\n- For finishing food, not for salting pasta water",
  },
  {
    name: "Roasted Hazelnuts",
    category: "Pantry",
    vendor: "Northwind Goods",
    icon: Nut,
    hue: 55,
    prices: [390, 790],
    stock: 34,
    headline: "Roasted dark, skins rubbed off",
    description:
      "Roasted in small trays until they smell like praline. Nothing added.\n\n- 250 g bag\n- Ingredients: hazelnuts\n- Contains nuts",
  },
  {
    name: "Oat and Ginger Biscuits",
    category: "Pantry",
    vendor: "Harbor & Co",
    icon: Cookie,
    hue: 60,
    prices: [260, 620],
    stock: 6,
    tags: ["New"],
    headline: "Crisp at the edge, chewy in the middle",
    description:
      "Made with browned butter and two kinds of ginger. They travel well and go stale slowly.\n\n- 200 g, about 12 biscuits\n- Contains gluten and milk",
  },
  {
    name: "Cold Brew Coffee",
    category: "Drinks",
    vendor: "Harbor & Co",
    icon: Coffee,
    hue: 50,
    prices: [210, 450],
    stock: 60,
    featured: true,
    headline: "Steeped for 18 hours, ready to pour",
    description:
      "Low in acidity, with notes of cocoa and toasted bread. Drink it over ice or warm it gently.\n\n- 330 ml bottle\n- About 160 mg of caffeine\n- Keep refrigerated after opening",
  },
  {
    name: "Harbor Blend Coffee Beans",
    category: "Drinks",
    vendor: "Harbor & Co",
    icon: Bean,
    hue: 40,
    prices: [690, 1450],
    stock: 45,
    featured: true,
    tags: ["Bestseller"],
    headline: "A medium roast for every kind of brewer",
    description:
      "Beans from Colombia and Ethiopia, roasted twice a week. Expect milk chocolate, dried fruit and a clean finish.\n\n- 250 g whole beans\n- Roast date on the bag\n- Best from one to six weeks after roasting",
  },
  {
    name: "Sparkling Lemonade",
    category: "Drinks",
    vendor: "Harbor & Co",
    icon: CupSoda,
    hue: 100,
    prices: [120, 320],
    stock: 150,
    headline: "Sharp, dry and only just sweet",
    description:
      "Pressed lemons, a little sugar and a lot of bubbles.\n\n- 330 ml bottle\n- 5 g of sugar per 100 ml",
  },
  {
    name: "Herbal Tea Blend",
    category: "Drinks",
    vendor: "Northwind Goods",
    icon: Leaf,
    hue: 145,
    prices: [300, 790],
    stock: 0,
    headline: "Mint, lemon balm and chamomile",
    description:
      "A calm evening tea without caffeine. The herbs are dried whole, so it looks like a small garden in the pot.\n\n- 60 g, about 30 cups\n- Steep for 5 minutes",
  },
  {
    name: "Blood Orange Cordial",
    category: "Drinks",
    vendor: "Harbor & Co",
    icon: Citrus,
    hue: 35,
    prices: [380, 890],
    stock: 22,
    tags: ["New"],
    headline: "One part cordial, six parts water",
    description:
      "Bright and slightly bitter. Mix it with sparkling water, or pour it over vanilla ice cream.\n\n- 500 ml bottle, about 14 glasses\n- Keep refrigerated after opening",
  },
  {
    name: "Beech Cooking Spoon",
    category: "Kitchen",
    vendor: "Fern & Field",
    icon: Utensils,
    hue: 65,
    prices: [320, 900],
    stock: 70,
    headline: "Flat on one side, so it reaches the corners",
    description:
      "Carved from one piece of beech and finished with linseed oil. The flat edge scrapes a pan clean without scratching it.\n\n- 30 cm\n- Wash by hand and oil it now and then",
  },
  {
    name: "Stoneware Serving Bowl",
    category: "Kitchen",
    vendor: "Fern & Field",
    icon: Soup,
    hue: 200,
    prices: [1450, 3400],
    stock: 1,
    featured: true,
    tags: ["Limited"],
    purchaseLimit: 2,
    headline: "Thrown by hand, glazed in deep blue",
    description:
      "Wide enough for a salad for four. The glaze pools a little differently in each one.\n\n- 26 cm across\n- Dishwasher and oven safe to 220 °C\n- Limited to two per order",
  },
  {
    name: "Linen Tea Towel",
    category: "Kitchen",
    vendor: "Fern & Field",
    icon: WashingMachine,
    hue: 85,
    prices: [450, 1250],
    stock: 35,
    headline: "Thirsty linen that gets softer with every wash",
    description:
      "Heavy enough to dry a full rack of dishes, and to hang where people can see it.\n\n- 50 × 70 cm, 100% linen\n- Machine wash at 60 °C",
  },
  {
    name: "Olive Oil Pitcher",
    category: "Kitchen",
    vendor: "Fern & Field",
    icon: Amphora,
    hue: 115,
    prices: [980, 2300],
    stock: 18,
    tags: ["New"],
    headline: "Pours a thin line and does not drip",
    description:
      "Glazed inside and raw outside, so it is easy to hold with oily hands. The dark clay keeps light out.\n\n- 350 ml\n- Wash by hand",
  },
  {
    name: "Beeswax Candle",
    category: "Home",
    vendor: "Harbor & Co",
    icon: Flame,
    hue: 70,
    prices: [600, 1600],
    stock: 25,
    featured: true,
    headline: "Burns for 40 hours and smells faintly of honey",
    description:
      "Pure beeswax with a cotton wick. No perfume is needed.\n\n- 7 × 10 cm\n- Let the top melt fully on the first evening",
  },
  {
    name: "Reading Lamp",
    category: "Home",
    vendor: "Fern & Field",
    icon: Lamp,
    hue: 300,
    prices: [3900, 8900],
    stock: 9,
    headline: "Warm light that stays where you point it",
    description:
      "A powder-coated steel lamp with a weighted base. Every part can be replaced with a screwdriver.\n\n- 42 cm high, with a 2 m fabric cord\n- E27 bulb, not included",
  },
  {
    name: "Birch Fire Starters",
    category: "Home",
    vendor: "Northwind Goods",
    icon: FlameKindling,
    hue: 30,
    prices: [210, 590],
    stock: 90,
    headline: "Catches in seconds, even when it is damp",
    description:
      "Birch bark and wood wool bound with plant wax. One is enough for a fireplace, two for a campfire.\n\n- Box of 24\n- No paraffin",
  },
];

export const reviews: { product: string; name: string | null; rating: number; comment: string }[] =
  [
    {
      product: "Wildflower Honey",
      name: "Maya",
      rating: 5,
      comment: "The jar was empty in a week. Great on yogurt.",
    },
    {
      product: "Wildflower Honey",
      name: "Oscar",
      rating: 4,
      comment:
        "Lovely flavor. It had set firmly when it arrived, but a warm water bath fixed that.",
    },
    { product: "Wildflower Honey", name: null, rating: 5, comment: "Tastes like late summer." },
    {
      product: "Harbor Blend Coffee Beans",
      name: "Priya",
      rating: 5,
      comment: "Works equally well as espresso and filter. Roasted four days before it got here.",
    },
    {
      product: "Harbor Blend Coffee Beans",
      name: "Jonas",
      rating: 4,
      comment: "Good everyday coffee. I would like a larger bag.",
    },
    {
      product: "Sea Salt Flakes",
      name: "Elena",
      rating: 5,
      comment: "Exactly the right crunch on tomatoes.",
    },
    {
      product: "Linen Tea Towel",
      name: "Tom",
      rating: 3,
      comment: "Needed a couple of washes before it absorbed anything. Very good after that.",
    },
    {
      product: "Beeswax Candle",
      name: "Ada",
      rating: 5,
      comment: "Burns evenly and the smell is subtle, which is what I wanted.",
    },
    {
      product: "Reading Lamp",
      name: "Noah",
      rating: 5,
      comment: "Solid. The arm stays exactly where I leave it.",
    },
    {
      product: "Cold Brew Coffee",
      name: null,
      rating: 4,
      comment: "Strong but smooth. Better over ice than warmed.",
    },
  ];

export const vendorReviews: {
  vendor: (typeof vendors)[number]["name"];
  name: string;
  rating: number;
  comment: string;
}[] = [
  {
    vendor: "Northwind Goods",
    name: "Priya",
    rating: 5,
    comment: "Everything arrived well packed, with a handwritten note about the harvest.",
  },
  {
    vendor: "Harbor & Co",
    name: "Jonas",
    rating: 5,
    comment: "You can taste that somebody cares. The second order was roasted that same week.",
  },
  {
    vendor: "Harbor & Co",
    name: "Elena",
    rating: 4,
    comment: "Lovely candles and quick answers to my questions.",
  },
  {
    vendor: "Fern & Field",
    name: "Oscar",
    rating: 5,
    comment: "They fixed a spoon I had cracked myself. Who does that?",
  },
];

export const promotionCodes = [
  { code: "WELCOME10", discountType: "PERCENT", discountValue: 10 },
  {
    code: "FIVEOFF",
    discountType: "FIXED",
    discountValue: 500,
    minimumItemsValueCents: 3000,
  },
] as const;

export const legalDocuments = [
  {
    key: "PRIVACY_NOTICE",
    title: "Privacy notice",
    content:
      "This is a demo store, and this text is a placeholder.\n\n## What is stored\n\nAn order stores the name, email, phone number and address typed at checkout. They are used only to show the order and create its receipt.\n\n## Please do not enter real details\n\nCheckout is filled in with a fictional person. Keep it that way: nothing is delivered, and the data is deleted regularly.\n\n## Cookies\n\nThe store uses cookies only for the cart and for opening the orders made in this browser. There is no analytics or advertising.",
  },
  {
    key: "TERMS_OF_SALE",
    title: "Terms of sale",
    content:
      "This is a demo store, and this text is a placeholder.\n\n## No real sales\n\nNothing shown here is for sale. Payments are made with a payment provider's test service, no money moves, and nothing is delivered.\n\n## Prices\n\nPrices include value added tax.\n\n## Payment\n\nAn order reserves its products for a short time while it is being paid. If the payment does not arrive in time, the order expires and the products become available to others.",
  },
  {
    key: "RETURNS_AND_CANCELLATION",
    title: "Returns and cancellation",
    content:
      "This is a demo store, and this text is a placeholder.\n\n## Returns\n\nIn a real store, this page would tell how to return a product within 14 days.\n\n## Refunds\n\nA refund is made to the original payment method, and its receipt appears on the order page.",
  },
  {
    key: "CONTACT_INFORMATION",
    title: "Contact information",
    content:
      "This is a demo store, and this text is a placeholder.\n\nThe company behind the store and its contact details are shown at the bottom of every page. They are fictional.",
  },
] as const;

export const customers = [
  { name: "Maya Lindholm", email: "maya@example.com", city: "Helsinki", postalCode: "00100" },
  { name: "Oscar Berg", email: "oscar@example.com", city: "Tampere", postalCode: "33100" },
  { name: "Priya Nair", email: "priya@example.com", city: "Turku", postalCode: "20100" },
  { name: "Jonas Falk", email: "jonas@example.com", city: "Oulu", postalCode: "90100" },
  { name: "Elena Rossi", email: "elena@example.com", city: "Espoo", postalCode: "02100" },
];
