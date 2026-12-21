import type { Allergen, Appliance } from "../lib/types";
import { FOODS } from "./foods";

export type MealType = "desayuno" | "comida" | "cena" | "snack";

type RecipeDef = {
  id: string;
  name: string;
  meal: MealType;
  minutes: number;
  // ingredientes para 1 persona: [clave de alimento, cantidad]
  ingredients: [string, number][];
  steps: string[];
  needs?: Appliance[]; // aparatos necesarios para la receta base (la sartén y el cazo siempre se suponen)
  airfryer?: { minutes: number; steps: string[] };
  tip?: string;
};

export type Recipe = RecipeDef & {
  kcal: number; // por ración
  protein: number;
  allergens: Allergen[];
  vegetarian: boolean;
};

const DEFS: RecipeDef[] = [
  // ───────── Desayunos ─────────
  {
    id: "avena-platano",
    name: "Avena caliente con plátano",
    meal: "desayuno",
    minutes: 5,
    ingredients: [["avena", 40], ["leche", 150], ["platano", 1]],
    steps: [
      "Calienta la leche en un cazo a fuego medio, sin que hierva.",
      "Añade la avena y remueve 3 minutos, hasta que espese.",
      "Sirve con el plátano en rodajas por encima y una pizca de canela.",
    ],
  },
  {
    id: "tostada-aguacate-huevo",
    name: "Tostada de aguacate y huevo",
    meal: "desayuno",
    minutes: 8,
    ingredients: [["pan", 2], ["aguacate", 70], ["huevo", 1], ["tomate", 50]],
    steps: [
      "Tuesta el pan.",
      "Haz el huevo a la plancha con unas gotas de aceite, 2 o 3 minutos.",
      "Aplasta el aguacate con una pizca de sal y úntalo en las tostadas.",
      "Pon el tomate en rodajas y el huevo encima.",
    ],
    airfryer: {
      minutes: 8,
      steps: [
        "Tuesta el pan 2 minutos a 180 °C.",
        "Casca el huevo en un cuenco pequeño apto para freidora y cuécelo 5 minutos a 180 °C.",
        "Aplasta el aguacate con sal, úntalo en el pan y añade el tomate y el huevo.",
      ],
    },
  },
  {
    id: "yogur-fresas-nueces",
    name: "Yogur griego con fresas y nueces",
    meal: "desayuno",
    minutes: 3,
    ingredients: [["yogurGriego", 150], ["fresas", 100], ["nueces", 15], ["miel", 1]],
    steps: [
      "Pon el yogur en un bol.",
      "Corta las fresas y añádelas, junto con las nueces troceadas.",
      "Termina con la miel.",
    ],
  },
  {
    id: "tortilla-espinacas-tostada",
    name: "Tortilla francesa de espinacas con tostada",
    meal: "desayuno",
    minutes: 8,
    ingredients: [["huevo", 2], ["espinacas", 60], ["pan", 1], ["aceite", 0.5]],
    steps: [
      "Saltea las espinacas 1 minuto en la sartén con el aceite.",
      "Bate los huevos con una pizca de sal y viértelos sobre las espinacas.",
      "Cuaja la tortilla 2 minutos por cada lado.",
      "Sírvela con la tostada.",
    ],
  },
  {
    id: "batido-platano-avena",
    name: "Batido de plátano, avena y cacahuete",
    meal: "desayuno",
    minutes: 5,
    ingredients: [["leche", 250], ["platano", 1], ["avena", 30], ["cacahuete", 10]],
    steps: [
      "Pon todos los ingredientes en el vaso de la batidora.",
      "Tritura 1 minuto, hasta que quede suave.",
      "Sin batidora: aplasta bien el plátano con un tenedor, mezcla con el resto y remueve.",
    ],
  },
  {
    id: "tostada-pavo-queso",
    name: "Tostada de pavo y queso fresco con naranja",
    meal: "desayuno",
    minutes: 5,
    ingredients: [["pan", 2], ["pavo", 40], ["quesoFresco", 40], ["naranja", 1]],
    steps: [
      "Tuesta el pan.",
      "Unta el queso fresco y coloca el pavo por encima.",
      "Acompaña con la naranja pelada.",
    ],
    airfryer: {
      minutes: 5,
      steps: [
        "Tuesta el pan 2 minutos a 180 °C.",
        "Unta el queso fresco y coloca el pavo.",
        "Acompaña con la naranja pelada.",
      ],
    },
  },

  {
    id: "bol-fruta-almendras",
    name: "Bol de fruta con almendras y miel",
    meal: "desayuno",
    minutes: 5,
    ingredients: [["platano", 1], ["fresas", 150], ["naranja", 1], ["almendras", 25], ["miel", 1]],
    steps: [
      "Pela y corta el plátano y la naranja, y corta las fresas.",
      "Ponlo todo en un bol.",
      "Añade las almendras troceadas y un hilo de miel.",
    ],
  },

  // ───────── Comidas ─────────
  {
    id: "pollo-arroz-brocoli",
    name: "Pollo con arroz integral y brócoli",
    meal: "comida",
    minutes: 25,
    ingredients: [["pollo", 150], ["arroz", 70], ["brocoli", 150], ["aceite", 1]],
    steps: [
      "Hierve el arroz en agua con sal unos 20 minutos y escúrrelo.",
      "Corta el pollo en tiras y dóralo en la sartén con la mitad del aceite, 6 minutos.",
      "Cuece el brócoli 5 minutos en agua hirviendo.",
      "Junta todo en el plato y aliña con el resto del aceite.",
    ],
    airfryer: {
      minutes: 25,
      steps: [
        "Pon el arroz a hervir en agua con sal, unos 20 minutos.",
        "Mezcla el pollo en tiras y el brócoli con el aceite y sal.",
        "Cocínalo en la freidora 12 minutos a 190 °C, removiendo a mitad.",
        "Sirve sobre el arroz escurrido.",
      ],
    },
    tip: "Cuece arroz para dos días y guárdalo en la nevera: la próxima vez tardarás 10 minutos.",
  },
  {
    id: "ensalada-atun-garbanzos",
    name: "Ensalada de atún, garbanzos y huevo",
    meal: "comida",
    minutes: 15,
    ingredients: [["garbanzos", 150], ["atun", 1], ["huevo", 1], ["tomate", 100], ["ensalada", 80], ["aceite", 1]],
    steps: [
      "Cuece el huevo 10 minutos en agua hirviendo, enfríalo y pélalo.",
      "Pon la ensalada, el tomate en trozos y los garbanzos escurridos en un bol.",
      "Añade el atún y el huevo troceado.",
      "Aliña con el aceite y sal.",
    ],
  },
  {
    id: "wrap-pollo-verduras",
    name: "Wrap de pollo y verduras con hummus",
    meal: "comida",
    minutes: 15,
    ingredients: [["wrap", 1], ["pollo", 120], ["pimiento", 80], ["ensalada", 50], ["hummus", 30], ["aceite", 0.5]],
    steps: [
      "Corta el pollo y el pimiento en tiras y dóralos 7 minutos en la sartén con el aceite.",
      "Unta el hummus en el wrap.",
      "Añade la ensalada, el pollo y el pimiento, y enróllalo.",
    ],
    airfryer: {
      minutes: 12,
      steps: [
        "Mezcla el pollo y el pimiento en tiras con el aceite y sal.",
        "Cocínalos 8 minutos a 190 °C en la freidora.",
        "Unta el hummus en el wrap, añade la ensalada y el relleno, y enróllalo.",
      ],
    },
  },
  {
    id: "pasta-tomate-atun",
    name: "Pasta integral con tomate y atún",
    meal: "comida",
    minutes: 20,
    ingredients: [["pasta", 70], ["tomateTriturado", 120], ["atun", 1], ["cebolla", 30], ["espinacas", 40], ["aceite", 1]],
    steps: [
      "Cuece la pasta según el paquete, unos 10 minutos.",
      "Mientras, sofríe la cebolla picada con el aceite 4 minutos.",
      "Añade el tomate y las espinacas, y cocina 5 minutos.",
      "Incorpora el atún y la pasta escurrida, y mezcla.",
    ],
  },
  {
    id: "lentejas-verduras",
    name: "Lentejas rápidas con verduras",
    meal: "comida",
    minutes: 20,
    ingredients: [["lentejas", 200], ["zanahoria", 60], ["cebolla", 40], ["pimiento", 60], ["patata", 100], ["aceite", 1]],
    steps: [
      "Pica la cebolla, el pimiento y la zanahoria y sofríelos 5 minutos con el aceite.",
      "Añade la patata en dados pequeños y cúbrela con agua. Cuece 10 minutos.",
      "Incorpora las lentejas ya cocidas y cocina 5 minutos más.",
      "Rectifica de sal y sirve.",
    ],
    tip: "Con lentejas de bote bien escurridas es una comida lista en 20 minutos.",
  },
  {
    id: "salmon-boniato",
    name: "Salmón con boniato y ensalada",
    meal: "comida",
    minutes: 25,
    ingredients: [["salmon", 130], ["boniato", 200], ["ensalada", 80], ["aceite", 0.5]],
    needs: ["oven"],
    steps: [
      "Calienta el horno a 200 °C.",
      "Corta el boniato en trozos y hornéalo 20 minutos con la mitad del aceite.",
      "Añade el salmón con sal los últimos 10 minutos.",
      "Sirve con la ensalada.",
    ],
    airfryer: {
      minutes: 20,
      steps: [
        "Corta el boniato en trozos pequeños con la mitad del aceite y sal.",
        "Cocínalo 10 minutos a 200 °C en la freidora.",
        "Añade el salmón y cocina 8 minutos más.",
        "Sirve con la ensalada.",
      ],
    },
  },
  {
    id: "bol-quinoa-tofu",
    name: "Bol de quinoa, tofu y verduras",
    meal: "comida",
    minutes: 25,
    ingredients: [["quinoa", 60], ["tofu", 120], ["brocoli", 100], ["zanahoria", 60], ["aceite", 1]],
    steps: [
      "Lava la quinoa y cuécela 12 minutos en el doble de agua con sal.",
      "Corta el tofu en cubos y dóralo 6 minutos en la sartén con la mitad del aceite.",
      "Cuece el brócoli y la zanahoria en tiras 5 minutos.",
      "Monta el bol y aliña con el resto del aceite.",
    ],
    airfryer: {
      minutes: 20,
      steps: [
        "Lava la quinoa y cuécela 12 minutos en el doble de agua con sal.",
        "Mezcla el tofu en cubos, el brócoli y la zanahoria con el aceite y sal.",
        "Cocínalo 12 minutos a 190 °C en la freidora, removiendo a mitad.",
        "Monta el bol con la quinoa.",
      ],
    },
  },
  {
    id: "garbanzos-espinacas-huevo",
    name: "Garbanzos con espinacas y huevo",
    meal: "comida",
    minutes: 15,
    ingredients: [["garbanzos", 200], ["espinacas", 100], ["huevo", 1], ["tomateTriturado", 80], ["aceite", 1]],
    steps: [
      "Calienta el aceite en una sartén y añade el tomate. Cocina 3 minutos.",
      "Incorpora los garbanzos escurridos y las espinacas. Cocina 5 minutos.",
      "Haz un hueco, casca el huevo y tapa 3 minutos, hasta que cuaje.",
    ],
  },

  // ───────── Cenas ─────────
  {
    id: "tortilla-espinacas-queso",
    name: "Tortilla de espinacas y queso fresco",
    meal: "cena",
    minutes: 15,
    ingredients: [["huevo", 2], ["espinacas", 60], ["quesoFresco", 50], ["aceite", 0.5], ["ensalada", 100]],
    steps: [
      "Saltea las espinacas 2 minutos en la sartén con el aceite.",
      "Bate los huevos con sal, añade el queso fresco desmenuzado y viértelo sobre las espinacas.",
      "Cuaja la tortilla 3 minutos por cada lado.",
      "Sírvela con la ensalada.",
    ],
  },
  {
    id: "pollo-calabacin-champis",
    name: "Pollo con calabacín y champiñones",
    meal: "cena",
    minutes: 20,
    ingredients: [["pollo", 150], ["calabacin", 150], ["champi", 100], ["patata", 150], ["aceite", 1]],
    steps: [
      "Corta el calabacín, los champiñones y la patata en trozos pequeños.",
      "Dora el pollo en tiras 6 minutos con la mitad del aceite y resérvalo.",
      "Saltea las verduras y la patata 10 minutos con el resto del aceite, tapadas.",
      "Vuelve a añadir el pollo, con sal y pimienta, y cocina 2 minutos más.",
    ],
    airfryer: {
      minutes: 18,
      steps: [
        "Corta el calabacín, los champiñones y la patata en trozos pequeños.",
        "Mézclalos con el pollo en tiras, el aceite, sal y pimienta.",
        "Cocínalo 15 minutos a 190 °C en la freidora, removiendo a mitad.",
      ],
    },
  },
  {
    id: "merluza-patata",
    name: "Merluza con patata y pimiento",
    meal: "cena",
    minutes: 25,
    ingredients: [["merluza", 150], ["patata", 200], ["pimiento", 60], ["aceite", 1]],
    steps: [
      "Corta la patata en rodajas finas y cuécela 10 minutos en agua con sal.",
      "Saltea el pimiento en tiras 4 minutos con la mitad del aceite.",
      "Cocina la merluza a la plancha 3 minutos por lado, con sal y limón.",
      "Sirve todo junto con el resto del aceite.",
    ],
    airfryer: {
      minutes: 20,
      steps: [
        "Corta la patata en rodajas finas con la mitad del aceite y sal.",
        "Cocínala 10 minutos a 190 °C en la freidora.",
        "Añade el pimiento en tiras y la merluza con sal y unas gotas de limón.",
        "Cocina 8 minutos más.",
      ],
    },
  },
  {
    id: "revuelto-gambas-calabacin",
    name: "Revuelto de gambas y calabacín",
    meal: "cena",
    minutes: 15,
    ingredients: [["gambas", 150], ["huevo", 2], ["calabacin", 150], ["aceite", 1]],
    steps: [
      "Corta el calabacín en dados y saltéalo 5 minutos con el aceite.",
      "Añade las gambas y cocina 3 minutos.",
      "Incorpora los huevos batidos y remueve 2 minutos, hasta que cuajen.",
    ],
  },
  {
    id: "hamburguesa-ternera",
    name: "Hamburguesa de ternera con ensalada",
    meal: "cena",
    minutes: 20,
    ingredients: [["ternera", 120], ["pan", 2], ["tomate", 100], ["ensalada", 60], ["aceite", 0.5]],
    steps: [
      "Mezcla la ternera con sal y pimienta y forma una hamburguesa.",
      "Cocínala en la sartén con el aceite, 4 minutos por lado.",
      "Tuesta el pan y monta la hamburguesa con el tomate en rodajas.",
      "Acompaña con la ensalada.",
    ],
    airfryer: {
      minutes: 15,
      steps: [
        "Mezcla la ternera con sal y pimienta y forma una hamburguesa.",
        "Cocínala 10 minutos a 190 °C en la freidora, dándole la vuelta a mitad.",
        "Tuesta el pan 2 minutos en la freidora y monta con el tomate.",
        "Acompaña con la ensalada.",
      ],
    },
  },
  {
    id: "crema-calabacin",
    name: "Crema de calabacín con tostada y queso fresco",
    meal: "cena",
    minutes: 25,
    ingredients: [["calabacin", 250], ["patata", 100], ["cebolla", 40], ["quesoFresco", 40], ["pan", 1], ["aceite", 1]],
    steps: [
      "Sofríe la cebolla picada 3 minutos con el aceite.",
      "Añade el calabacín y la patata en trozos, y cúbrelo con agua. Cuece 15 minutos.",
      "Tritura con la batidora hasta que quede fina y rectifica de sal.",
      "Sirve con el queso fresco por encima y la tostada.",
    ],
  },
  {
    id: "tofu-verduras-arroz",
    name: "Tofu salteado con verduras y arroz",
    meal: "cena",
    minutes: 20,
    ingredients: [["tofu", 150], ["arroz", 50], ["pimiento", 80], ["champi", 80], ["zanahoria", 60], ["aceite", 1]],
    steps: [
      "Hierve el arroz en agua con sal 18 minutos y escúrrelo.",
      "Corta el tofu en cubos y dóralo 5 minutos con la mitad del aceite.",
      "Añade las verduras en tiras y saltea 6 minutos.",
      "Mezcla con el arroz y sirve.",
    ],
  },

  // ───────── Meriendas y snacks ─────────
  {
    id: "yogur-almendras",
    name: "Yogur con almendras",
    meal: "snack",
    minutes: 2,
    ingredients: [["yogur", 125], ["almendras", 15]],
    steps: ["Pon el yogur en un bol y añade las almendras."],
  },
  {
    id: "manzana-cacahuete",
    name: "Manzana con crema de cacahuete",
    meal: "snack",
    minutes: 3,
    ingredients: [["manzana", 1], ["cacahuete", 15]],
    steps: ["Corta la manzana en gajos y acompáñala con la crema de cacahuete."],
  },
  {
    id: "hummus-crudites",
    name: "Hummus con zanahoria y pepino",
    meal: "snack",
    minutes: 5,
    ingredients: [["hummus", 50], ["zanahoria", 100], ["pepino", 80]],
    steps: ["Corta la zanahoria y el pepino en bastones y moja en el hummus."],
  },
  {
    id: "tostada-pavo",
    name: "Tostada de pavo y tomate",
    meal: "snack",
    minutes: 4,
    ingredients: [["pan", 1], ["pavo", 40], ["tomate", 50]],
    steps: ["Tuesta el pan y añade el tomate en rodajas y el pavo."],
  },
];

export const RECIPES: Recipe[] = DEFS.map((d) => {
  let kcal = 0;
  let protein = 0;
  const allergens = new Set<Allergen>();
  let vegetarian = true;
  for (const [key, amount] of d.ingredients) {
    const f = FOODS[key];
    if (!f) throw new Error(`Alimento desconocido en ${d.id}: ${key}`);
    kcal += f.kcal * amount;
    protein += f.protein * amount;
    f.allergens?.forEach((a) => allergens.add(a));
    if (f.animal) vegetarian = false;
  }
  return { ...d, kcal: Math.round(kcal), protein: Math.round(protein), allergens: [...allergens], vegetarian };
});

export const recipeById = (id: string) => RECIPES.find((r) => r.id === id);

export type Method = { minutes: number; steps: string[]; viaAirfryer: boolean };

// Elige cómo se cocina según los aparatos que tiene la usuaria.
export function methodFor(r: Recipe, appliances: Appliance[]): Method | null {
  if (r.airfryer && appliances.includes("airfryer")) {
    return { minutes: r.airfryer.minutes, steps: r.airfryer.steps, viaAirfryer: true };
  }
  const needs = r.needs ?? [];
  if (needs.every((n) => appliances.includes(n))) {
    return { minutes: r.minutes, steps: r.steps, viaAirfryer: false };
  }
  return null;
}
