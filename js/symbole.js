// Passendes Symbol für eine Mahlzeit aus ihrem Namen (für Einträge ohne Foto und ohne Produktbild).
// Die Liste geht der Reihe nach: das erste Stichwort, das im Namen vorkommt, gewinnt.

const REGELN = [
  ['🥤', ['shake', 'proteindrink', 'smoothie', 'drink']],
  ['🍫', ['riegel', 'schoko', 'schokolade', 'praline', 'brownie']],
  ['🍛', ['curry', 'dal ', 'dhal', 'kottu', 'biryani']],
  ['🫓', ['roti', 'naan', 'dosa', 'idli', 'chapati', 'paratha', 'fladenbrot']],
  ['🍝', ['pasta', 'nudel', 'spaghetti', 'penne', 'lasagne', 'ravioli', 'tortellini', 'gnocchi', 'älplermagronen', 'magronen']],
  ['🍕', ['pizza']],
  ['🍔', ['burger']],
  ['🌯', ['wrap', 'burrito']],
  ['🥙', ['döner', 'kebab', 'falafel', 'pita']],
  ['🌮', ['taco']],
  ['🍣', ['sushi', 'maki']],
  ['🍜', ['ramen', 'pho', 'nudelsuppe']],
  ['🍲', ['suppe', 'eintopf', 'chili', 'gulasch', 'bouillon']],
  ['🥗', ['salat', 'bowl']],
  ['🥣', ['müesli', 'müsli', 'porridge', 'haferflocken', 'hafer', 'birchermüesli', 'cornflakes', 'granola']],
  ['🍳', ['omelett', 'rührei', 'spiegelei', ' ei', 'eier']],
  ['🍗', ['poulet', 'huhn', 'hähnchen', 'chicken', 'pute', 'truthahn']],
  ['🥩', ['steak', 'fleisch', 'rind', 'schwein', 'lamm', 'hack', 'cordon']],
  ['🐟', ['fisch', 'lachs', 'thunfisch', 'forelle', 'egli', 'crevetten']],
  ['🧀', ['käse', 'fondue', 'raclette', 'mozzarella', 'feta', 'hüttenkäse', 'cottage']],
  ['🥛', ['milch', 'joghurt', 'jogurt', 'quark', 'skyr', 'kefir']],
  ['🍵', ['tee', 'chai', 'paal']],
  ['☕', ['kaffee', 'espresso', 'cappuccino', 'latte', 'café']],
  ['🍚', ['reis', 'risotto']],
  ['🥔', ['kartoffel', 'härdöpfel', 'rösti', 'gschwellti', 'kartoffelstock']],
  ['🍟', ['pommes', 'frites', 'chips']],
  ['🥪', ['sandwich', 'toast', 'panini', 'brötchen', 'gipfeli', 'zopf']],
  ['🍞', ['brot']],
  ['🫘', ['linsen', 'bohnen', 'kichererbsen', 'tofu', 'tempeh', 'edamame']],
  ['🥦', ['gemüse', 'brokkoli', 'broccoli', 'zucchetti', 'spinat', 'karotten', 'rüebli']],
  ['🍌', ['banane']],
  ['🍎', ['apfel', 'äpfel']],
  ['🫐', ['beeren', 'heidelbeer', 'himbeer', 'erdbeer']],
  ['🍊', ['orange', 'mandarine']],
  ['🥜', ['nüsse', 'nuss', 'mandeln', 'erdnuss', 'cashew']],
  ['🍰', ['kuchen', 'torte', 'cake', 'muffin', 'cookie', 'guetzli', 'keks']],
  ['🍨', ['glace', 'eiscreme', 'gelato']],
  ['🍺', ['bier']],
  ['🍷', ['wein', 'prosecco']],
  ['💧', ['wasser']],
];

export function symbolFuer(name) {
  const t = ` ${String(name || '').toLowerCase()} `;
  for (const [symbol, woerter] of REGELN) {
    if (woerter.some((w) => t.includes(w))) return symbol;
  }
  return '🍽️';
}
