export type IngredientKind =
  | "potato"
  | "onion"
  | "skewer"
  | "bottle"
  | "chili"
  | "cheese"
  | "tomato"
  | "honey"
  | "bacon";

export type Flavor = {
  id: string;
  name: string;
  /** Title split into display lines. */
  lines: string[];
  /** Pack script line printed on the bag. */
  packLabel: string;
  color: string;
  deep: string;
  glow: string;
  /** Text colour that reads on `color`. */
  ink: string;
  /** Bag body colours used by the generated pack art. */
  bag: [string, string];
  seal: string;
  chip: string;
  ingredient: IngredientKind;
  ingredientColor: string;
};

export const FLAVORS: Flavor[] = [
  {
    id: "classic",
    name: "Classic",
    lines: ["CLASSIC"],
    packLabel: "Classic",
    color: "#f5b800",
    deep: "#a86d00",
    glow: "#ffd84a",
    ink: "#2a1a00",
    bag: ["#ffd400", "#f2a900"],
    seal: "#e09a00",
    chip: "#f6c64d",
    ingredient: "potato",
    ingredientColor: "#b98546",
  },
  {
    id: "sour-cream-onion",
    name: "Sour Cream & Onion",
    lines: ["SOUR CREAM", "& ONION"],
    packLabel: "Sour Cream & Onion",
    color: "#1f9a45",
    deep: "#0b4d22",
    glow: "#5fd17f",
    ink: "#ffffff",
    bag: ["#2db352", "#0e6b2c"],
    seal: "#0b5a24",
    chip: "#efd27a",
    ingredient: "onion",
    ingredientColor: "#b0285a",
  },
  {
    id: "barbecue",
    name: "Barbecue",
    lines: ["BARBECUE"],
    packLabel: "Barbecue",
    color: "#d9481c",
    deep: "#5e1f0a",
    glow: "#ff8a52",
    ink: "#ffffff",
    bag: ["#4a2817", "#25120a"],
    seal: "#c8261d",
    chip: "#e0782c",
    ingredient: "skewer",
    ingredientColor: "#7a3b16",
  },
  {
    id: "salt-vinegar",
    name: "Salt & Vinegar",
    lines: ["SALT &", "VINEGAR"],
    packLabel: "Salt & Vinegar",
    color: "#2f8fdc",
    deep: "#0f3f75",
    glow: "#7cc4ff",
    ink: "#ffffff",
    bag: ["#36a3f0", "#1565c0"],
    seal: "#0f58a8",
    chip: "#f4d36a",
    ingredient: "bottle",
    ingredientColor: "#8d1f2b",
  },
  {
    id: "flamin-hot",
    name: "Flamin' Hot",
    lines: ["FLAMIN'", "HOT"],
    packLabel: "Flamin' Hot",
    color: "#c8102e",
    deep: "#5c0614",
    glow: "#ff4b5c",
    ink: "#ffffff",
    bag: ["#ef2b21", "#a8130f"],
    seal: "#111111",
    chip: "#e0321e",
    ingredient: "chili",
    ingredientColor: "#d61f1f",
  },
  {
    id: "cheddar-sour-cream",
    name: "Cheddar & Sour Cream",
    lines: ["CHEDDAR &", "SOUR CREAM"],
    packLabel: "Cheddar & Sour Cream",
    color: "#f0782a",
    deep: "#7a3008",
    glow: "#ffb070",
    ink: "#ffffff",
    bag: ["#ff6a2b", "#e0401c"],
    seal: "#d0901a",
    chip: "#f29a35",
    ingredient: "cheese",
    ingredientColor: "#f7a823",
  },
  {
    id: "all-dressed",
    name: "All Dressed",
    lines: ["ALL", "DRESSED"],
    packLabel: "All Dressed",
    color: "#7b3fa8",
    deep: "#331152",
    glow: "#b67ce6",
    ink: "#ffffff",
    bag: ["#8e44c4", "#4f1d84"],
    seal: "#5a2390",
    chip: "#e6a640",
    ingredient: "tomato",
    ingredientColor: "#d23a2a",
  },
  {
    id: "sweet-southern-heat-bbq",
    name: "Sweet Southern Heat Barbecue",
    lines: ["SWEET SOUTHERN", "HEAT BARBECUE"],
    packLabel: "Sweet Southern Heat BBQ",
    color: "#b3242c",
    deep: "#4d0a0f",
    glow: "#ef5f62",
    ink: "#ffffff",
    bag: ["#d4262b", "#8f0f16"],
    seal: "#9a1018",
    chip: "#e2602a",
    ingredient: "honey",
    ingredientColor: "#e59a1c",
  },
  {
    id: "bacon-grilled-cheese",
    name: "Bacon Grilled Cheese",
    lines: ["BACON GRILLED", "CHEESE"],
    packLabel: "Bacon Grilled Cheese",
    color: "#f2a33a",
    deep: "#7a4310",
    glow: "#ffd08a",
    ink: "#2a1500",
    bag: ["#f6c46a", "#d98a2b"],
    seal: "#b5651d",
    chip: "#f0b450",
    ingredient: "bacon",
    ingredientColor: "#b8432e",
  },
];

export const DEFAULT_FLAVOR = 4; // Flamin' Hot, as in the source hero
export const BAG_PRICE = 2.49;
export const BOX_SAVING = 1.49;

export const pad2 = (n: number) => String(n).padStart(2, "0");
