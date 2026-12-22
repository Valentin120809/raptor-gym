# 1.64.1 : saisie rapide — tartines, petits nombres, mesures de cuisine
import subprocess, sys
JS = """
const d = await import('../js/data.js'), e = await import('../js/engine.js');
const p = s => e.parseMeal(s, d.FOODS).map(x => `${d.FOODS[x.i]?.name.fr} ${x.g}`).join(' | ');
const T = [['4 œufs + 4 tartines', 'Œuf entier 220 | Baguette 120'], ['deux oeufs', 'Œuf entier 110'], ['4x oeufs', 'Œuf entier 220'],
  ['1,5 l de lait', 'Lait demi-écrémé 1500'], ['2 cuillères à soupe d’huile d’olive', 'Huile d’olive 20'], ['10 amandes', 'Amandes 12'],
  ['2 pizzas', 'Pizza reine 700'], ['2 tranches de jambon', 'Jambon blanc 80'], ['2 tomates', 'Tomate 240'], ['eau', 'Eau du robinet 100'], ['1 assiette de pâtes', 'Pâtes cuites 0']];
let bad = 0;
for (const [s, w] of T) { const r = p(s); if (r !== w) bad++; console.log(r === w ? 'ok ' : 'KO ', s, '->', r); }
process.exit(bad ? 1 : 0);
"""
sys.exit(subprocess.run(['node', '--experimental-default-type=module', '--input-type=module', '-e', JS], cwd='dev').returncode)
