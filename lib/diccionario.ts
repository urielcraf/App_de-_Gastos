import type { TipoLugar } from "./tipos";

/**
 * Claves de categoría. Se ligan a las categorías de cada persona por su ícono
 * (que no cambia aunque renombren la categoría).
 */
export type Clave =
  | "super" | "comida" | "cafe" | "transporte" | "casa" | "salud" | "entretenimiento"
  | "ropa" | "suscripciones" | "educacion" | "mascotas" | "regalos" | "otros";

export const ICONO_DE_CLAVE: Record<Clave, string> = {
  super: "cart", comida: "utensils", cafe: "coffee", transporte: "car", casa: "home",
  salud: "pill", entretenimiento: "ticket", ropa: "shirt", suscripciones: "repeat",
  educacion: "book", mascotas: "paw", regalos: "gift", otros: "package",
};

/** palabra (normalizada, sin acentos) → categoría */
const PALABRAS: Record<Clave, string[]> = {
  super: [
    "despensa", "mandado", "super", "supermercado", "abarrotes", "verdura", "verduras", "fruta",
    "frutas", "carne", "pollo", "huevo", "huevos", "leche", "tortillas", "tortilla", "pan",
    "queso", "jamon", "arroz", "frijol", "frijoles", "aceite", "azucar", "cafe molido", "agua embotellada",
    "garrafon", "papel de bano", "detergente", "jabon", "limpieza", "cloro", "fruteria",
    "carniceria", "tortilleria", "panaderia", "pescado", "mariscos crudos", "cereal", "yogurt",
  ],
  comida: [
    "comida", "comer", "cena", "cenar", "desayuno", "desayunar", "almuerzo", "lonche",
    "restaurante", "tacos", "taco", "tortas", "torta", "pizza", "hamburguesa", "hamburguesas",
    "sushi", "quesadillas", "pozole", "birria", "mariscos", "fonda", "cocina economica",
    "buffet", "alitas", "boneless", "tamales", "gorditas", "sopes", "enchiladas", "chilaquiles",
    "menudo", "carnitas", "barbacoa", "pastor", "hot dog", "hotdogs", "burritos", "ramen",
    "pollo asado", "rostizado", "comida corrida", "rappi", "uber eats", "didi food", "propina",
  ],
  cafe: [
    "cafe", "cafecito", "capuchino", "latte", "frappe", "antojo", "antojos", "botana", "botanas",
    "refresco", "refrescos", "coca", "snack", "snacks", "dulces", "dulce", "chocolate",
    "helado", "nieve", "paleta", "elote", "esquite", "esquites", "galletas", "papitas",
    "sabritas", "pan dulce", "concha", "donas", "pastel", "postre", "agua fresca", "jugo", "licuado",
  ],
  transporte: [
    "gasolina", "gas del carro", "uber", "didi", "taxi", "camion", "metro", "metrobus",
    "pasaje", "caseta", "casetas", "estacionamiento", "peaje", "verificacion", "tenencia",
    "refaccion", "refacciones", "llanta", "llantas", "mecanico", "taller", "lavado", "autolavado",
    "autobus", "transporte", "tren", "boleto de avion", "vuelo", "aceite del carro", "servicio del carro",
    "bici", "scooter", "parquimetro", "tag", "televia",
  ],
  casa: [
    "renta", "luz", "cfe", "agua", "gas", "internet", "telefono", "celular", "recarga",
    "predial", "mantenimiento", "plomero", "electricista", "muebles", "mueble", "colchon",
    "focos", "ferreteria", "pintura", "jardinero", "trabajadora", "limpieza de casa", "hipoteca",
    "cable", "izzi", "totalplay", "telmex", "megacable", "telcel", "lavanderia", "tintoreria",
    "electrodomestico", "licuadora", "sartenes", "decoracion", "home depot",
  ],
  salud: [
    "farmacia", "medicina", "medicinas", "medicamento", "medicamentos", "doctor", "doctora",
    "medico", "consulta", "dentista", "analisis", "laboratorio", "hospital", "vitaminas",
    "lentes", "optica", "terapia", "psicologo", "psicologa", "seguro medico", "pastillas",
    "inyeccion", "curaciones", "gimnasio", "gym", "suplementos", "proteina",
  ],
  entretenimiento: [
    "cine", "pelicula", "concierto", "boletos", "boleto", "bar", "antro", "cerveza", "cervezas",
    "chelas", "chela", "vino", "mezcal", "tequila", "juego", "juegos", "videojuego", "fiesta",
    "salida", "museo", "teatro", "partido", "futbol", "boliche", "karaoke", "feria", "parque",
    "viaje", "hotel", "airbnb", "vacaciones", "palomitas",
  ],
  ropa: [
    "ropa", "zapatos", "tenis", "camisa", "camiseta", "playera", "pantalon", "pantalones",
    "vestido", "chamarra", "sudadera", "calcetines", "corte de pelo", "corte", "peluqueria",
    "barberia", "barbero", "estetica", "unas", "perfume", "maquillaje", "shampoo", "crema",
    "desodorante", "rastrillo", "cosmeticos", "lentes de sol", "bolsa", "cartera", "cinturon",
  ],
  suscripciones: [
    "netflix", "spotify", "disney", "hbo", "hbo max", "prime", "amazon prime", "youtube premium",
    "icloud", "google one", "chatgpt", "claude", "suscripcion", "membresia", "apple music",
    "paramount", "vix", "crunchyroll", "xbox game pass", "playstation plus", "canva", "adobe",
  ],
  educacion: [
    "colegiatura", "escuela", "curso", "cursos", "libro", "libros", "utiles", "clase", "clases",
    "taller de", "inscripcion", "diplomado", "maestria", "universidad", "papeleria", "copias",
    "impresiones", "uniforme",
  ],
  mascotas: [
    "veterinario", "veterinaria", "croquetas", "perro", "perrito", "gato", "gatito", "mascota",
    "arena", "vacuna del perro", "estetica canina", "juguete del perro",
  ],
  regalos: [
    "regalo", "regalos", "cumpleanos", "donacion", "intercambio", "aguinaldo", "detalle",
    "flores", "posada", "navidad",
  ],
  otros: [],
};

/** Mapa de búsqueda: frase normalizada → clave. Frases de varias palabras primero. */
export const FRASES_CATEGORIA: { frase: string[]; clave: Clave }[] = Object.entries(PALABRAS)
  .flatMap(([clave, lista]) => lista.map((f) => ({ frase: f.split(" "), clave: clave as Clave })))
  .sort((a, b) => b.frase.length - a.frase.length);

export interface Cadena {
  nombre: string;
  alias: string[]; // normalizados
  tipo: TipoLugar;
  clave?: Clave;
}

/** Cadenas y lugares comunes en México. */
export const CADENAS: Cadena[] = [
  { nombre: "Walmart", alias: ["walmart", "wal mart", "walmart express"], tipo: "super", clave: "super" },
  { nombre: "Bodega Aurrera", alias: ["bodega aurrera", "aurrera"], tipo: "super", clave: "super" },
  { nombre: "Soriana", alias: ["soriana"], tipo: "super", clave: "super" },
  { nombre: "Chedraui", alias: ["chedraui"], tipo: "super", clave: "super" },
  { nombre: "La Comer", alias: ["la comer", "comercial mexicana"], tipo: "super", clave: "super" },
  { nombre: "Fresko", alias: ["fresko"], tipo: "super", clave: "super" },
  { nombre: "City Market", alias: ["city market"], tipo: "super", clave: "super" },
  { nombre: "Superama", alias: ["superama"], tipo: "super", clave: "super" },
  { nombre: "HEB", alias: ["heb", "h e b"], tipo: "super", clave: "super" },
  { nombre: "Costco", alias: ["costco"], tipo: "super", clave: "super" },
  { nombre: "Sam's Club", alias: ["sams", "sam's", "sams club", "sam's club"], tipo: "super", clave: "super" },
  { nombre: "Mi Bodega", alias: ["mi bodega"], tipo: "super", clave: "super" },
  { nombre: "Calimax", alias: ["calimax"], tipo: "super", clave: "super" },
  { nombre: "Ley", alias: ["casa ley"], tipo: "super", clave: "super" },
  { nombre: "Alsuper", alias: ["alsuper", "al super"], tipo: "super", clave: "super" },
  { nombre: "3B", alias: ["3b", "tres b"], tipo: "super", clave: "super" },
  { nombre: "Neto", alias: ["neto", "tiendas neto"], tipo: "super", clave: "super" },
  { nombre: "OXXO", alias: ["oxxo", "el oxxo"], tipo: "tienda" },
  { nombre: "7-Eleven", alias: ["seven", "7 eleven", "7-eleven", "seven eleven"], tipo: "tienda" },
  { nombre: "Circle K", alias: ["circle k"], tipo: "tienda" },
  { nombre: "Extra", alias: ["tiendas extra"], tipo: "tienda" },
  { nombre: "Farmacias Guadalajara", alias: ["farmacias guadalajara", "farmacia guadalajara"], tipo: "farmacia", clave: "salud" },
  { nombre: "Farmacias del Ahorro", alias: ["farmacia del ahorro", "farmacias del ahorro", "del ahorro"], tipo: "farmacia", clave: "salud" },
  { nombre: "Farmacias Similares", alias: ["similares", "farmacias similares", "doctor simi", "dr simi"], tipo: "farmacia", clave: "salud" },
  { nombre: "Farmacias Benavides", alias: ["benavides"], tipo: "farmacia", clave: "salud" },
  { nombre: "Farmacia San Pablo", alias: ["san pablo"], tipo: "farmacia", clave: "salud" },
  { nombre: "Pemex", alias: ["pemex"], tipo: "gasolinera", clave: "transporte" },
  { nombre: "OXXO Gas", alias: ["oxxo gas"], tipo: "gasolinera", clave: "transporte" },
  { nombre: "G500", alias: ["g500", "g 500"], tipo: "gasolinera", clave: "transporte" },
  { nombre: "BP", alias: ["bp"], tipo: "gasolinera", clave: "transporte" },
  { nombre: "Shell", alias: ["shell"], tipo: "gasolinera", clave: "transporte" },
  { nombre: "Mobil", alias: ["mobil"], tipo: "gasolinera", clave: "transporte" },
  { nombre: "Starbucks", alias: ["starbucks", "starbuck"], tipo: "cafe", clave: "cafe" },
  { nombre: "Punta del Cielo", alias: ["punta del cielo"], tipo: "cafe", clave: "cafe" },
  { nombre: "Italian Coffee", alias: ["italian coffee"], tipo: "cafe", clave: "cafe" },
  { nombre: "Krispy Kreme", alias: ["krispy kreme"], tipo: "cafe", clave: "cafe" },
  { nombre: "McDonald's", alias: ["mcdonalds", "mc donalds", "mcdonald's"], tipo: "restaurante", clave: "comida" },
  { nombre: "Burger King", alias: ["burger king"], tipo: "restaurante", clave: "comida" },
  { nombre: "KFC", alias: ["kfc", "kentucky"], tipo: "restaurante", clave: "comida" },
  { nombre: "Domino's", alias: ["dominos", "domino's"], tipo: "restaurante", clave: "comida" },
  { nombre: "Little Caesars", alias: ["little caesars", "little cesars"], tipo: "restaurante", clave: "comida" },
  { nombre: "Vips", alias: ["vips"], tipo: "restaurante", clave: "comida" },
  { nombre: "Sanborns", alias: ["sanborns"], tipo: "restaurante", clave: "comida" },
  { nombre: "Toks", alias: ["toks"], tipo: "restaurante", clave: "comida" },
  { nombre: "Carl's Jr", alias: ["carls", "carl's jr", "carls jr"], tipo: "restaurante", clave: "comida" },
  { nombre: "Subway", alias: ["subway"], tipo: "restaurante", clave: "comida" },
  { nombre: "Liverpool", alias: ["liverpool"], tipo: "tienda", clave: "ropa" },
  { nombre: "El Palacio de Hierro", alias: ["palacio de hierro"], tipo: "tienda", clave: "ropa" },
  { nombre: "Coppel", alias: ["coppel"], tipo: "tienda" },
  { nombre: "Suburbia", alias: ["suburbia"], tipo: "tienda", clave: "ropa" },
  { nombre: "Zara", alias: ["zara"], tipo: "tienda", clave: "ropa" },
  { nombre: "H&M", alias: ["h&m", "h and m", "h y m"], tipo: "tienda", clave: "ropa" },
  { nombre: "C&A", alias: ["c&a", "c y a"], tipo: "tienda", clave: "ropa" },
  { nombre: "Shein", alias: ["shein"], tipo: "en_linea", clave: "ropa" },
  { nombre: "Amazon", alias: ["amazon"], tipo: "en_linea" },
  { nombre: "Mercado Libre", alias: ["mercado libre", "mercadolibre"], tipo: "en_linea" },
  { nombre: "Temu", alias: ["temu"], tipo: "en_linea" },
  { nombre: "Rappi", alias: ["rappi"], tipo: "en_linea", clave: "comida" },
  { nombre: "Uber Eats", alias: ["uber eats"], tipo: "en_linea", clave: "comida" },
  { nombre: "DiDi Food", alias: ["didi food"], tipo: "en_linea", clave: "comida" },
  { nombre: "Uber", alias: ["uber"], tipo: "servicio", clave: "transporte" },
  { nombre: "DiDi", alias: ["didi"], tipo: "servicio", clave: "transporte" },
  { nombre: "Home Depot", alias: ["home depot"], tipo: "tienda", clave: "casa" },
  { nombre: "Office Depot", alias: ["office depot"], tipo: "tienda", clave: "educacion" },
  { nombre: "Cinépolis", alias: ["cinepolis"], tipo: "servicio", clave: "entretenimiento" },
  { nombre: "Cinemex", alias: ["cinemex"], tipo: "servicio", clave: "entretenimiento" },
  { nombre: "CFE", alias: ["cfe"], tipo: "servicio", clave: "casa" },
  { nombre: "Telcel", alias: ["telcel"], tipo: "servicio", clave: "casa" },
  { nombre: "Telmex", alias: ["telmex"], tipo: "servicio", clave: "casa" },
  { nombre: "Izzi", alias: ["izzi"], tipo: "servicio", clave: "casa" },
  { nombre: "Totalplay", alias: ["totalplay", "total play"], tipo: "servicio", clave: "casa" },
  { nombre: "Netflix", alias: ["netflix"], tipo: "servicio", clave: "suscripciones" },
  { nombre: "Spotify", alias: ["spotify"], tipo: "servicio", clave: "suscripciones" },
];

/** Lugares genéricos que se dicen sin nombre propio. */
export const GENERICOS: { alias: string[]; nombre: string; tipo: TipoLugar; clave?: Clave }[] = [
  { alias: ["tianguis"], nombre: "Tianguis", tipo: "tianguis", clave: "super" },
  { alias: ["mercado", "mercadito"], nombre: "Mercado", tipo: "mercado", clave: "super" },
  { alias: ["super", "supermercado"], nombre: "Súper", tipo: "super", clave: "super" },
  { alias: ["tiendita", "tienda de la esquina", "abarrotes"], nombre: "Tiendita", tipo: "tienda" },
  { alias: ["farmacia"], nombre: "Farmacia", tipo: "farmacia", clave: "salud" },
  { alias: ["gasolinera"], nombre: "Gasolinera", tipo: "gasolinera", clave: "transporte" },
  { alias: ["panaderia"], nombre: "Panadería", tipo: "tienda", clave: "super" },
  { alias: ["carniceria"], nombre: "Carnicería", tipo: "tienda", clave: "super" },
  { alias: ["polleria"], nombre: "Pollería", tipo: "tienda", clave: "super" },
  { alias: ["verduleria", "fruteria"], nombre: "Frutería", tipo: "tienda", clave: "super" },
  { alias: ["tortilleria"], nombre: "Tortillería", tipo: "tienda", clave: "super" },
  { alias: ["papeleria"], nombre: "Papelería", tipo: "tienda", clave: "educacion" },
  { alias: ["ferreteria"], nombre: "Ferretería", tipo: "tienda", clave: "casa" },
  { alias: ["lavanderia"], nombre: "Lavandería", tipo: "servicio", clave: "casa" },
  { alias: ["taqueria"], nombre: "Taquería", tipo: "restaurante", clave: "comida" },
  { alias: ["cafeteria"], nombre: "Cafetería", tipo: "cafe", clave: "cafe" },
  { alias: ["fonda", "cocina economica"], nombre: "Fonda", tipo: "restaurante", clave: "comida" },
];

/** Categoría por defecto según el tipo de lugar. */
export const CLAVE_POR_TIPO: Partial<Record<TipoLugar, Clave>> = {
  super: "super",
  tianguis: "super",
  mercado: "super",
  restaurante: "comida",
  cafe: "cafe",
  farmacia: "salud",
  gasolinera: "transporte",
};
