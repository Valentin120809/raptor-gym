// Menus de fast-food à composer : valeurs PAR PORTION telles que vendues (pas pour 100 g).
// Sources (relevées sur les sites des enseignes le 21 oct. 2026, via nutriscan.app) :
//   McDonald's : mcdonalds.fr ; Burger King : burgerking.fr ; KFC : kfc.fr ; Quick : « Déclaration nutritionnelle » du 6 oct. 2026.
//   O'Tacos ne publie aucune valeur : tacos M = analyse en laboratoire de la CLCV (dossier du 25 mai 2023, 442 g).
// Fibres : les enseignes ne les publient pas (sauf l'ancien tableau officiel McDonald's de 2014, repris quand le produit existe encore) ;
//   McDeal (relevé le 5 déc. 2026) : sandwichs, P'tit Sundae nature, P'tit Milkshake vanille, McPops = fiches mcdonalds.fr ; P'tit Sundae caramel et
//   P'tit Milkshake fraise = FatSecret (fiches McDonald's France) ; P'tit Sundae chocolat = estimé comme le caramel (les Sundae chocolat et caramel
//   ont presque les mêmes valeurs) ; boissons 25 cl = 40 cl × 0,625.
//   les autres fibres sont des estimations d'après des produits comparables (signalé dans l'appli).
// Nuggets McDonald's 6 et 9 : calculés à partir de la boîte de 4 (même produit). Boissons 50 cl McDonald's : 40 cl × 1,25 (même boisson).
// Format d'un produit : [base, nom, taille, kcal, protéines, glucides, lipides, fibres]
//   base = même produit dans une autre taille (sert à passer de Menu à Maxi) ; taille : S, M, L, C (canette) ou '' (toutes formules).

const N = (fr, en, it) => ({ fr, en, it: it || en });
const DRINKV = (n, cl) => `${n} ${cl} cl`;
const FRIES = s => ({ S: N('Frites (petite portion)', 'Small fries', 'Patatine (piccola)'), M: N('Frites (moyenne portion)', 'Medium fries', 'Patatine (media)'), L: N('Frites (grande portion)', 'Large fries', 'Patatine (grande)') })[s];

const MCDO = {
  id: 'mcdo', name: 'McDonald’s', icon: 'burger', k: ['mcdo', 'macdo', 'mcdonalds', 'mcdeal'],
  // McDeal (depuis le 5 mai 2026, mcdonalds.fr/nos-produits/menus/mcdeal) : sandwich McDeal (taille 'D', vendu seulement dans ce menu)
  //   + petite frite + petite boisson 25 cl + 1 produit au choix (taille 'd' : P'tit Sundae, espresso, café allongé, donut sucré, P'tit Milkshake, McPops).
  menuOnly: ['D'],
  menus: [
    { name: N('Best Of', 'Best Of', 'Best Of'), main: [''], side: ['M', ''], drink: ['M'] },
    { name: N('Maxi Best Of', 'Maxi Best Of', 'Maxi Best Of'), main: [''], side: ['L', ''], drink: ['L'] },
    { name: N('McDeal', 'McDeal', 'McDeal'), main: ['D'], side: ['S'], drink: ['S'], dessert: ['d'], need: ['main', 'side', 'drink', 'dessert'] },
  ],
  main: [
    ['bigmac', 'Big Mac', '', 530, 27, 42, 27, 3], ['bt1', 'Big Tasty (1 steak)', '', 706, 37, 46, 41, 3], ['bt2', 'Big Tasty (2 steaks)', '', 961, 58, 46, 60, 3],
    ['280', '280 Original', '', 772, 44, 55, 41, 3], ['mcx1', 'McExtreme (1 steak)', '', 852, 45, 43, 55, 3], ['mcx2', 'McExtreme (2 steaks)', '', 1185, 72, 43, 80, 3],
    ['rd', 'Royal Deluxe', '', 549, 30, 34, 32, 3], ['rb', 'Royal Bacon', '', 492, 30, 38, 24, 2], ['rc', 'Royal Cheese', '', 525, 31, 39, 27, 3],
    ['cbo', 'CBO', '', 659, 27, 57, 35, 3], ['mcch', 'McChicken', '', 434, 19, 45, 19, 3], ['wrap', 'McWrap New York & Poulet Bacon', '', 552, 22, 56, 26, 3],
    ['wrapv', 'McWrap Veggie', '', 539, 18, 49, 29, 4], ['fof', 'Filet-O-Fish', '', 329, 15, 36, 14, 2], ['fny', 'Fish New York', '', 460, 19, 45, 22, 2],
    ['dcb', 'Double Cheeseburger', '', 442, 27, 31, 23, 2], ['dcbb', 'Double Cheese Bacon', '', 456, 28, 31, 24, 2], ['cb', 'Cheeseburger', '', 300, 16, 30, 13, 2],
    ['hb', 'Hamburger', '', 253, 13, 29, 8.9, 2], ['n6', 'Chicken McNuggets ×6', '', 261, 15, 19.5, 13.5, 1.5], ['n9', 'Chicken McNuggets ×9', '', 391.5, 22.5, 29.3, 20.3, 2],
    ['n20', 'Chicken McNuggets ×20', '', 872, 51, 65, 45, 5], ['vn', 'Veggie McPlant Nuggets', '', 189, 8.8, 14, 10, 2], ['caes', 'Salade Caesar Poulet', '', 402, 25, 27, 21, 3],
    ['dealb', 'McDeal Bœuf', 'D', 435, 25, 31, 23, 2.1], ['dealp', 'McDeal Poulet', 'D', 445, 19, 50, 18, 3.5], ['dealf', 'McDeal Poisson', 'D', 333, 15, 40, 12, 2.6],
    ['croq', 'Croque McDo', '', 255, 13, 28, 9.7, 2], ['mcfish', 'McFish', '', 284, 14, 38, 7.9, 2], ['ptw', 'P’tit Wrap Ranch', '', 319, 11, 32, 16, 2],
  ],
  side: [
    ['fr', FRIES('S'), 'S', 231, 2.7, 29, 11, 3], ['fr', FRIES('M'), 'M', 328, 3.9, 41, 16, 4], ['fr', FRIES('L'), 'L', 434, 5.1, 54, 21, 6],
    ['pot', 'Deluxe Potatoes (moyenne)', 'M', 227, 2.8, 26, 12, 3], ['pot', 'Deluxe Potatoes (grande)', 'L', 330, 4, 37, 17, 4],
    ['sal', N('P’tite Salade', 'Side salad', 'Insalatina'), '', 7, 0.7, 0.7, 0, 0.6], ['n4', 'Chicken McNuggets ×4', '', 174, 10, 13, 9, 1],
  ],
  drink: [
    ['coca', DRINKV('Coca-Cola', 25), 'S', 101.3, 0, 25.6, 0, 0], ['zero', DRINKV('Coca-Cola Sans-Sucres', 25), 'S', 1.3, 0, 0, 0, 0],
    ['fanta', DRINKV('Fanta Orange Sans-Sucres', 25), 'S', 5, 0, 0.8, 0, 0], ['sprite', DRINKV('Sprite Sans-Sucres', 25), 'S', 2.5, 0, 0, 0, 0],
    ['oasis', DRINKV('Oasis Tropical Sans-Sucres', 25), 'S', 11.9, 0, 3, 0, 0], ['tea', DRINKV('Lipton Ice Tea pêche Sans-Sucres', 25), 'S', 2.5, 0, 0, 0, 0],
    ['eau', N('Eau', 'Water', 'Acqua'), 'S', 0, 0, 0, 0, 0],
    ['coca', DRINKV('Coca-Cola', 40), 'M', 162, 0, 41, 0, 0], ['coca', DRINKV('Coca-Cola', 50), 'L', 202.5, 0, 51.3, 0, 0],
    ['zero', DRINKV('Coca-Cola Sans-Sucres', 40), 'M', 2, 0, 0, 0, 0], ['zero', DRINKV('Coca-Cola Sans-Sucres', 50), 'L', 2.5, 0, 0, 0, 0],
    ['fanta', DRINKV('Fanta Orange Sans-Sucres', 40), 'M', 8, 0, 1.2, 0, 0], ['fanta', DRINKV('Fanta Orange Sans-Sucres', 50), 'L', 10, 0, 1.5, 0, 0],
    ['sprite', DRINKV('Sprite Sans-Sucres', 40), 'M', 4, 0, 0, 0, 0], ['sprite', DRINKV('Sprite Sans-Sucres', 50), 'L', 5, 0, 0, 0, 0],
    ['oasis', DRINKV('Oasis Tropical Sans-Sucres', 40), 'M', 19, 0, 4.8, 0, 0], ['oasis', DRINKV('Oasis Tropical Sans-Sucres', 50), 'L', 23.8, 0, 6, 0, 0],
    ['tea', DRINKV('Lipton Ice Tea pêche Sans-Sucres', 40), 'M', 4, 0, 0, 0, 0], ['tea', DRINKV('Lipton Ice Tea pêche Sans-Sucres', 50), 'L', 5, 0, 0, 0, 0],
    ['eau', N('Eau', 'Water', 'Acqua'), 'M', 0, 0, 0, 0, 0], ['eau', N('Eau', 'Water', 'Acqua'), 'L', 0, 0, 0, 0, 0],
    ['ms', 'Milkshake vanille (40 cl)', '', 315, 8.7, 56, 6.2, 0],
  ],
  sauce: [
    ['k', 'Ketchup', '', 13, 0.2, 2.9, 0, 0], ['spf', 'Sauce Pommes-Frites', '', 27, 0.1, 1.7, 2.2, 0], ['cur', 'Sauce Curry', '', 45, 0.2, 9.9, 0.4, 0],
    ['bbq', 'Sauce Classic Barbecue', '', 48, 0.2, 11, 0.3, 0], ['chi', 'Sauce Chinoise', '', 52, 0.2, 12, 0.3, 0], ['cd', 'Sauce Creamy Deluxe', '', 79, 0.2, 0.8, 8.2, 0],
    ['cae', 'Sauce Caesar', '', 29, 1, 4, 1, 0],
  ],
  dessert: [
    ['ps', 'P’tit Sundae', 'd', 96, 2.5, 16, 2.5, 0], ['psc', 'P’tit Sundae nappage caramel', 'd', 163, 2.8, 30, 3.5, 0],
    ['psh', 'P’tit Sundae nappage chocolat', 'd', 163, 2.8, 30, 3.5, 0.3], ['pmv', 'P’tit Milkshake vanille (22,5 cl)', 'd', 257, 5.5, 46, 5.7, 0],
    ['pmf', 'P’tit Milkshake fraise (22,5 cl)', 'd', 254, 5.6, 45, 5.7, 0], ['pop', 'McPops (×1)', 'd', 121, 1.8, 12, 7, 0.5],
    ['esp', 'Espresso', 'd', 1, 0.1, 0, 0, 0], ['cal', N('Café allongé', 'Long coffee', 'Caffè lungo'), 'd', 2, 0.2, 0, 0, 0], ['ap', 'Apple Pie', '', 242, 2.8, 29, 12, 1.5], ['ck', 'Cookie Fourré Choconuts', '', 380, 5, 50, 18, 2],
    ['dn', 'Donut Sucré', 'd', 286, 4, 29, 17, 1], ['dcn', 'Donut Cacao-Noisette', '', 330, 5, 28, 22, 2], ['mf', 'Muffin aux Myrtilles', '', 480, 6.1, 63, 22, 1.5],
    ['chc', 'Cheesecake nappage chocolat', '', 498, 8.6, 52, 28, 1.5], ['pom', 'P’tite Pomme', '', 42, 0.2, 9, 0.2, 2],
  ],
};

const BK = {
  id: 'bk', name: 'Burger King', icon: 'burger', k: ['bk'],
  menus: [
    { name: N('Menu', 'Meal', 'Menu'), side: ['M', ''], drink: ['M'] },
    { name: N('Maxi', 'Large', 'Maxi'), side: ['L', ''], drink: ['L'] },
  ],
  main: [
    ['wh', 'Whopper', '', 629, 28, 49, 35, 3], ['dwc', 'Double Whopper Cheese', '', 934, 52, 49, 58, 3], ['sh', 'Steakhouse', '', 829, 37, 54, 51, 3],
    ['dsh', 'Double Steakhouse', '', 1134, 61, 55, 74, 3], ['bk', 'Big King', '', 482, 27, 30, 28, 2], ['bkx', 'Big King XXL', '', 964, 56, 49, 59, 3],
    ['dcb', 'Double Cheese Bacon', '', 482, 29, 33, 25, 2], ['dcbx', 'Double Cheese Bacon XXL', '', 932, 60, 48, 55, 3], ['cbk', 'CBK', '', 795, 30, 62, 46, 3],
    ['dcbk', 'Double CBK', '', 1110, 46, 74, 68, 3], ['cls', 'Chicken Louisiane Steakhouse', '', 846, 38, 68, 46, 3], ['smc', 'Smoky Chicken', '', 585, 19, 42, 37, 3],
    ['kb', 'King Bacon', '', 403, 18, 31, 23, 2], ['kcb', 'King Chicken Bacon', '', 420, 14, 41, 21, 2], ['kf', 'King Fish', '', 398, 17, 38, 19, 2],
    ['bf', 'Big Fish', '', 484, 20, 41, 26, 2], ['vw', 'Veggie Whopper', '', 595, 27, 57, 29, 4], ['wcl', 'Wrap Chicken Louisiane', '', 726, 23, 53, 44, 3],
    ['cb', 'Cheeseburger', '', 305, 16, 29, 13, 2], ['hb', 'Hamburger', '', 266, 14, 29, 10, 2], ['kt5', 'Krispper Tenders ×5', '', 551, 40, 35, 28, 2],
    ['kn7', 'King Nuggets ×7', '', 260, 15, 25, 11, 1.5], ['kn10', 'King Nuggets ×10', '', 393, 24, 33, 19, 2], ['ccb', 'Caesar Chicken Bowl', '', 529, 25, 32, 33, 3],
  ],
  side: [
    ['fr', FRIES('S'), 'S', 239, 3, 36, 10, 3], ['fr', FRIES('M'), 'M', 309, 3.8, 46, 13, 4], ['fr', FRIES('L'), 'L', 423, 5.3, 63, 18, 5],
    ['gf', 'Gaufrette Fries (moyenne)', 'M', 247, 2.4, 21, 11, 3], ['gf', 'Gaufrette Fries (grande)', 'L', 349, 4.3, 37, 20, 4],
    ['or', 'Onion Rings ×6', 'M', 251, 4.3, 35, 11, 2], ['or', 'Onion Rings ×9', 'L', 377, 6.5, 52, 17, 3],
    ['cc', 'Chili Cheese ×6', 'M', 354, 11, 31, 21, 2], ['cc', 'Chili Cheese ×9', 'L', 531, 16, 46, 32, 3],
    ['sal', N('Petite salade', 'Side salad', 'Insalatina'), '', 51, 4, 1.5, 3, 1], ['car', 'King Carotte', '', 22, 0, 3.8, 0.3, 1.5],
  ],
  drink: [
    ['coca', DRINKV('Coca-Cola', 25), 'S', 101.3, 0, 25.6, 0, 0], ['zero', DRINKV('Coca-Cola Sans-Sucres', 25), 'S', 1.3, 0, 0, 0, 0],
    ['fanta', DRINKV('Fanta Orange Sans-Sucres', 25), 'S', 5, 0, 0.8, 0, 0], ['sprite', DRINKV('Sprite Sans-Sucres', 25), 'S', 2.5, 0, 0, 0, 0],
    ['oasis', DRINKV('Oasis Tropical Sans-Sucres', 25), 'S', 11.9, 0, 3, 0, 0], ['tea', DRINKV('Lipton Ice Tea pêche Sans-Sucres', 25), 'S', 2.5, 0, 0, 0, 0],
    ['eau', N('Eau', 'Water', 'Acqua'), 'S', 0, 0, 0, 0, 0],
    ['coca', DRINKV('Coca-Cola', 40), 'M', 168, 0, 42, 0, 0], ['coca', DRINKV('Coca-Cola', 50), 'L', 210, 0, 53, 0, 0],
    ['zero', DRINKV('Coca-Cola Zéro Sucres', 40), 'M', 1, 0, 0, 0, 0], ['zero', DRINKV('Coca-Cola Zéro Sucres', 50), 'L', 2, 0, 0, 0, 0],
    ['fanta', DRINKV('Fanta sans sucres', 40), 'M', 8, 0, 1.3, 0, 0], ['fanta', DRINKV('Fanta sans sucres', 50), 'L', 10, 0, 1.6, 0, 0],
    ['sprite', DRINKV('Sprite sans sucres', 40), 'M', 5, 0, 0, 0, 0], ['sprite', DRINKV('Sprite sans sucres', 50), 'L', 6, 0, 0, 0, 0],
    ['oasis', DRINKV('Oasis Tropical', 40), 'M', 26, 0, 4.6, 0, 0], ['oasis', DRINKV('Oasis Tropical', 50), 'L', 32, 0, 5.8, 0, 0],
    ['fuze', DRINKV('Fuze Tea Pêche Hibiscus', 40), 'M', 68, 0, 16, 0, 0], ['fuze', DRINKV('Fuze Tea Pêche Hibiscus', 50), 'L', 85, 0, 20, 0, 0],
    ['eau', 'Vittel 33 cl', 'M', 0, 0, 0, 0, 0], ['eau', 'Vittel 50 cl', 'L', 0, 0, 0, 0, 0],
  ],
  sauce: [
    ['k', 'Sauce Ketchup', '', 10, 0, 2.3, 0, 0], ['sf', 'Sauce pour les frites', '', 66, 0, 0, 7.2, 0], ['bbq', 'Sauce Barbecue', '', 35, 0, 7.8, 0, 0],
    ['and', 'Spicy Andalouse', '', 157, 0.3, 1.6, 17, 0], ['1954', 'Sauce 1954', '', 162, 0, 1.2, 17, 0], ['ran', 'Sauce Creamy Ranch', '', 163, 0, 1.4, 17, 0],
    ['mm', 'Sauce Moutarde Miel', '', 144, 0, 3.5, 14, 0], ['ched', 'Sauce Cheddar XXL', '', 163, 5.9, 5.9, 13, 0],
  ],
  dessert: [
    ['ksc', 'King Sundae Caramel', '', 177, 4, 30, 4.6, 0], ['ksch', 'King Sundae Chocolat', '', 196, 3.8, 33, 4.5, 0.5], ['kfn', 'King Fusion au Nutella', '', 417, 6.8, 57, 17, 1],
    ['kfl', 'King Fusion Lotus Biscoff', '', 424, 6.1, 54, 20, 1], ['cdc', 'Cookie Duo Chocolat', '', 400, 5.2, 51, 19, 2], ['dcn', 'Donut Chocolat Noisette', '', 313, 4.8, 27, 20, 1.5],
    ['csc', 'Creamy Shake Chocolate', '', 324, 6.8, 39, 15, 1],
  ],
};

const KFC = {
  id: 'kfc', name: 'KFC', icon: 'chicken',
  menus: [
    { name: N('Menu', 'Meal', 'Menu'), side: ['M', ''], drink: ['M'] },
    { name: N('Maxi', 'Large', 'Maxi'), side: ['L', ''], drink: ['L'] },
  ],
  main: [
    ['tcb', 'Tower Cheese & Bacon', '', 706.3, 29.5, 78.5, 29.3, 3], ['tsp', 'Tower Spicy', '', 677.5, 31.3, 72.5, 27.5, 3], ['kbb', 'Kentucky BBQ & Bacon', '', 806.4, 42.6, 69.3, 38.2, 3],
    ['dkb', 'Double Kentucky Burger', '', 1011.5, 65, 89.5, 42.6, 4], ['col', 'Colonel Original', '', 607.2, 29.5, 56.4, 30, 3], ['colb', 'Colonel Original Bacon', '', 698.3, 33.6, 77.1, 27.4, 3],
    ['cr', 'Crispy Burger', '', 384.6, 19.2, 39.6, 15.9, 2], ['crs', 'Crispy Burger Spicy', '', 381, 18.2, 42.7, 14.7, 2], ['kr', 'Krunchy', '', 334.1, 16.9, 34.3, 13.9, 2],
    ['bxo', 'Boxmaster Original', '', 685.6, 30.1, 59.2, 35.7, 3], ['bxs', 'Boxmaster Spicy', '', 710.8, 30.8, 69.7, 32.8, 3], ['tw', 'iTwist', '', 275.7, 12.3, 28.6, 12.9, 1.5],
    ['t2', '2 Tenders', '', 292.1, 20.2, 14, 17, 1], ['t5', '5 Tenders', '', 730.3, 50.6, 35, 42.4, 2], ['w3', '3 Hot Wings', '', 485.8, 22.7, 17.4, 36.2, 1],
    ['w8', '8 Hot Wings', '', 1295.4, 60.5, 46.5, 96.4, 2], ['sct', 'Salade Caesar Parmigiano Tenders', '', 416.1, 18.7, 32.5, 22.7, 3],
  ],
  side: [
    ['fr', FRIES('M'), 'M', 226, 4, 33.7, 9.2, 3], ['fr', FRIES('L'), 'L', 316.4, 5.6, 47.2, 12.9, 4], ['kf', 'Kentucky Fries', '', 509.6, 9.5, 57.5, 28.4, 4],
    ['cob', 'Cobette (épi de maïs)', '', 130.6, 5, 16.9, 3.7, 2.5], ['sal', N('Petite salade', 'Side salad', 'Insalatina'), '', 12.2, 0.9, 0.9, 0.3, 1],
    ['tom', N('Tomates cerises', 'Cherry tomatoes', 'Pomodorini'), '', 8, 0.3, 1.6, 0.2, 0.8], ['or5', 'Onion Rings ×5', '', 194.8, 5.6, 20.2, 9.7, 1.5],
    ['cf3', '3 Crousti’ Fromage Mozzarella', '', 204.7, 9.1, 15.3, 11.6, 1],
  ],
  // KFC ne publie pas ses boissons : valeurs des étiquettes Coca-Cola France (même boisson que chez Burger King, 42 kcal/100 ml)
  drink: [
    ['coca', DRINKV('Coca-Cola', 25), 'S', 101.3, 0, 25.6, 0, 0], ['zero', DRINKV('Coca-Cola Sans-Sucres', 25), 'S', 1.3, 0, 0, 0, 0],
    ['fanta', DRINKV('Fanta Orange Sans-Sucres', 25), 'S', 5, 0, 0.8, 0, 0], ['sprite', DRINKV('Sprite Sans-Sucres', 25), 'S', 2.5, 0, 0, 0, 0],
    ['oasis', DRINKV('Oasis Tropical Sans-Sucres', 25), 'S', 11.9, 0, 3, 0, 0], ['tea', DRINKV('Lipton Ice Tea pêche Sans-Sucres', 25), 'S', 2.5, 0, 0, 0, 0],
    ['eau', N('Eau', 'Water', 'Acqua'), 'S', 0, 0, 0, 0, 0],
    ['coca', DRINKV('Coca-Cola', 40), 'M', 168, 0, 42, 0, 0], ['coca', DRINKV('Coca-Cola', 50), 'L', 210, 0, 53, 0, 0],
    ['zero', DRINKV('Coca-Cola Zéro Sucres', 40), 'M', 1, 0, 0, 0, 0], ['zero', DRINKV('Coca-Cola Zéro Sucres', 50), 'L', 2, 0, 0, 0, 0],
    ['eau', N('Eau', 'Water', 'Acqua'), 'M', 0, 0, 0, 0, 0], ['eau', N('Eau', 'Water', 'Acqua'), 'L', 0, 0, 0, 0, 0],
  ],
  sauce: [],
  dessert: [
    ['scn', 'Sundae Chocolat Noisette', '', 275.7, 3.5, 34.3, 14.4, 1], ['sca', 'Sundae Caramel', '', 206.2, 2.6, 36.2, 5.6, 0], ['sva', 'Sundae Vanille', '', 148, 2.8, 24, 5, 0],
    ['ckn', 'Crousti’Kream au Nutella', '', 369, 5.2, 54.4, 15.1, 1], ['cks', 'Crousti’Kream Snickers', '', 379.7, 7.6, 53.3, 15.5, 1], ['cdc', 'Cookie Double Choco', '', 326.2, 3.4, 42.6, 15.5, 2],
    ['dn', 'Donut au Nutella', '', 265.2, 4.9, 32, 12.8, 1], ['pom', 'P’tite Pomme à Croquer', '', 42.4, 0.2, 8.8, 0.1, 2],
  ],
};

const QUICK = {
  id: 'quick', name: 'Quick', icon: 'burger',
  menus: [
    { name: N('Menu', 'Meal', 'Menu'), side: ['M', ''], drink: ['M'] },
    { name: N('Maxi', 'Large', 'Maxi'), side: ['L', ''], drink: ['L'] },
  ],
  main: [
    ['go', 'Giant Original', '', 545, 27, 27, 36, 2], ['gm', 'Giant Max', '', 657, 28, 38, 43, 3], ['gmc', 'Giant Max Chicken', '', 700, 23, 54, 42, 3],
    ['mg', 'Méga Giant', '', 859, 46, 38, 58, 3], ['lb', 'Long Bacon', '', 574, 33, 39, 32, 2], ['lc', 'Long Chicken', '', 528, 22, 50, 26, 2],
    ['lf', 'Long Fish', '', 503, 25, 45, 24, 2], ['lcb', 'Long Cordon Bleu', '', 631, 22, 51, 37, 2], ['ldcb', 'Long Double Cordon Bleu', '', 828, 32, 62, 49, 3],
    ['sc', 'Suprême ClassiQ', '', 758, 31, 71, 38, 3], ['ssc', 'Suprême Spicy Chicken', '', 758, 31, 71, 38, 3], ['sb', 'Suprême Bacon', '', 869, 44, 55, 56, 3],
    ['qt', 'Quick’n Toast', '', 619, 33, 48, 33, 2], ['cob', 'ClassiQ Crispy Onion (bœuf)', '', 435, 23, 29, 25, 2], ['coc', 'ClassiQ Crispy Onion (poulet)', '', 411, 14, 40, 20, 2],
    ['dcb', 'Double Cheeseburger', '', 407, 25, 29, 21, 2], ['dcbb', 'Double Cheeseburger Bacon', '', 446, 27, 29, 21, 2], ['cb', 'Cheeseburger', '', 279, 15, 28, 11, 2],
    ['hb', 'Hamburger', '', 271, 15, 28, 10, 2], ['jg', 'Junior Giant', '', 352, 16, 26, 20, 2], ['wgv', 'Wrap Giant Veggie', '', 462, 13, 40, 27, 3],
    ['wcb', 'Wrap Cheese & Bacon', '', 542, 22, 46, 30, 2], ['cd7', 'Chicken Dips ×7', '', 311, 19, 26, 14, 1.5], ['cd20', 'Chicken Dips ×20', '', 889, 53, 73, 41, 4],
    ['cw5', 'Chicken Wings ×5', '', 294, 29, 2, 18, 0],
  ],
  side: [
    ['fr', FRIES('S'), 'S', 172, 2, 23, 8, 2], ['fr', FRIES('M'), 'M', 296, 4, 39, 13, 4], ['fr', FRIES('L'), 'L', 404, 5, 53, 18, 5],
    ['ru', 'Rustiques (petite)', 'S', 167, 3, 21, 7, 2], ['ru', 'Rustiques (moyenne)', 'M', 261, 5, 33, 11, 3], ['ru', 'Rustiques (grande)', 'L', 384, 7, 48, 17, 4],
    ['sal', N('Petite salade', 'Side salad', 'Insalatina'), '', 11, 1, 1, 0, 1], ['or5', 'Onion Rings ×5', '', 192, 3, 26, 8, 1.5],
  ],
  drink: [
    ['coca', DRINKV('Coca-Cola', 35), 'M', 147, 0, 37, 0, 0], ['coca', DRINKV('Coca-Cola', 50), 'L', 210, 0, 53, 0, 0],
    ['zero', DRINKV('Coca Zero', 35), 'M', 1, 0, 0, 0, 0], ['zero', DRINKV('Coca Zero', 50), 'L', 2, 0, 0, 0, 0],
    ['fanta', DRINKV('Fanta', 35), 'M', 7, 0, 1, 0, 0], ['fanta', DRINKV('Fanta', 50), 'L', 10, 0, 2, 0, 0],
    ['sprite', DRINKV('Sprite', 35), 'M', 4, 0, 0, 0, 0], ['sprite', DRINKV('Sprite', 50), 'L', 5, 0, 0, 0, 0],
    ['fuze', DRINKV('Fuze Tea', 35), 'M', 60, 0, 14, 0, 0], ['fuze', DRINKV('Fuze Tea', 50), 'L', 85, 0, 20, 0, 0],
    ['tro', DRINKV('Tropico', 35), 'M', 21, 0, 4, 0, 0], ['tro', DRINKV('Tropico', 50), 'L', 30, 0, 6, 0, 0],
    ['eau', 'Volvic 50 cl', 'M', 0, 0, 0, 0, 0], ['eau', 'Volvic 50 cl', 'L', 0, 0, 0, 0, 0],
  ],
  sauce: [
    ['k', 'Ketchup', '', 12, 0, 3, 0, 0], ['may', 'Mayonnaise', '', 64, 0, 0, 7, 0], ['bbq', 'Sauce Barbecue', '', 41, 0, 10, 0, 0],
    ['gi', 'Sauce Giant', '', 135, 0, 1, 15, 0], ['cm', 'Sauce Curry Mango', '', 148, 0, 2, 15, 0], ['tar', 'Sauce Tartare', '', 159, 0, 1, 17, 0],
    ['lb', 'Sauce Long Bacon', '', 66, 0, 2, 6, 0], ['hs', 'Sauce Hot Salsa', '', 25, 0, 6, 0, 0],
  ],
  dessert: [
    ['ch5', 'Churros ×5', '', 348, 5, 40, 18, 1.5], ['msv', 'Milkshake Vanille', '', 199, 5, 37, 4, 0], ['mms', 'Mix Mania Snickers', '', 360, 5, 59, 11, 1],
    ['mmk', 'Mix Mania KitKat', '', 337, 5, 45, 15, 1], ['sfc', 'Softy Caramel', '', 221, 4, 34, 7, 0], ['ck3', 'Cookie Trois Choco', '', 307, 4, 42, 14, 2],
    ['fc', 'Fondant chocolat', '', 274, 4, 29, 15, 2],
  ],
};

const OTACOS = {
  id: 'otacos', name: 'O’Tacos', icon: 'tacos', k: ['otacos', 'tacos'],
  menus: [{ name: N('Menu', 'Meal', 'Menu'), side: [''], drink: ['C'] }],
  main: [['tm', N('Tacos M (1 viande, frites et sauce fromagère)', 'Tacos M (1 meat, fries & cheese sauce)', 'Tacos M (1 carne, patatine e salsa al formaggio)'), '', 1180, 37.6, 103.4, 66.7, 7.5]],
  side: [],
  // Canettes : étiquettes Coca-Cola France (42 kcal/100 ml)
  drink: [
    ['coca', DRINKV('Coca-Cola', 33), 'C', 139, 0, 35, 0, 0], ['zero', DRINKV('Coca-Cola Zéro', 33), 'C', 1, 0, 0, 0, 0],
    ['eau', N('Eau', 'Water', 'Acqua'), 'C', 0, 0, 0, 0, 0],
  ],
  sauce: [],
  dessert: [],
  note: 'otacosNote',
};

// Tasty Crousty (v1.42, demande de Valentin) : l'enseigne ne publie AUCUNE valeur nutritionnelle → tout est ESTIMÉ.
// Carte relevée le 12 déc. 2026 (fiches Uber Eats Angers et Paris 20). Original ≈ 750 g (presse : 730 à 800 g) ; Daily supposé ≈ 500 g.
// Les 3 sauces (blanche, curry, mixte) sont comptées pareil : rien ne permet de les différencier.
const CRD = [1000, 37, 113, 44, 3], CRO = [1500, 55, 170, 66, 4];
const TASTY = {
  id: 'tasty', name: 'Tasty Crousty', icon: 'bowl', k: ['tasty', 'crousty', 'poulet', 'riz'],
  menus: [],
  main: [
    ['cdb', 'Crousty Daily sauce blanche', '', ...CRD], ['cdc', 'Crousty Daily sauce curry', '', ...CRD], ['cdm', 'Crousty Daily mixte (blanche et curry)', '', ...CRD],
    ['cob', 'Crousty Original sauce blanche', '', ...CRO], ['coc', 'Crousty Original sauce curry', '', ...CRO], ['com', 'Crousty Original mixte (blanche et curry)', '', ...CRO],
  ],
  side: [
    ['ten', 'Tenders ×3 (Tasty Crousty)', '', 310, 22, 20, 16, 1], ['nem', 'Nems poulet ×3 (Tasty Crousty)', '', 330, 12, 33, 16, 2],
    ['win', 'Wings satay ×4', '', 300, 24, 6, 20, 0.5], ['yak', 'Yakitori boulettes de poulet ×2', '', 150, 11, 9, 8, 0.5],
    ['yab', 'Yakitori bœuf fromage ×2', '', 210, 12, 8, 14, 0.5],
  ],
  drink: [
    ['smo', 'Smoothie mangue ananas', '', 180, 1, 42, 0.5, 2], ['dad', 'Dada Cola (33 cl)', '', 139, 0, 35, 0, 0],
    ['dac', 'Dada Cola Cherry (33 cl)', '', 139, 0, 35, 0, 0], ['eau', N('Eau', 'Water', 'Acqua'), '', 0, 0, 0, 0, 0],
  ],
  sauce: [
    ['su', 'Sauce sucrée (Tasty Crousty)', '', 65, 0, 16, 0, 0], ['pi', 'Sauce piquante (Tasty Crousty)', '', 35, 0.5, 8, 0, 0],
    ['th', 'Sauce thaï (Tasty Crousty)', '', 60, 0, 15, 0, 0], ['bl', 'Sauce blanche (Tasty Crousty)', '', 120, 0.5, 2, 12, 0],
    ['cu', 'Sauce curry (Tasty Crousty)', '', 110, 0.5, 3, 11, 0],
  ],
  dessert: [
    ['mo', 'Misu Oreo', '', 420, 6, 45, 24, 1], ['mt', 'Misu Twix', '', 430, 6, 46, 25, 0.5], ['mr', 'Misu coco Rocher', '', 440, 6, 40, 28, 1.5],
    ['mfr', 'Misu fraise', '', 330, 5, 38, 18, 1], ['tad', 'Tarte au Daim', '', 430, 5, 45, 26, 1], ['tca', 'Tiramisu caramel beurre salé', '', 400, 6, 42, 23, 0],
    ['tda', 'Tiramisu Daim', '', 420, 6, 42, 25, 0.5], ['tnu', 'Tiramisu Nutella', '', 430, 7, 42, 26, 1],
  ],
  note: 'tastyNote',
  est: true,
};

export const CHAINS = [MCDO, BK, KFC, QUICK, OTACOS, TASTY];
