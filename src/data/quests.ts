/* quests.ts — the valley questline. Objective keys: see docs/ARCHITECTURE.md (get:, make:, kill:, talk:, reach:, flag:, gear:, use:). */
import { defQuest } from '../registry';
import { on } from '../core/events';
import { game } from '../state';
import { log } from '../ui/ui';
defQuest({ id: 'q1', giver: 'sato', name: 'De eerste stap', pre: [], obj: [{ k: 'get:hout', n: 5, l: 'Hout gehakt' }],
  intro: ['Kaizen. Eindelijk iemand die nog beweegt.', 'Dit dorp staat al jaren stil. Koning Stilstand heeft iedereen wijsgemaakt dat beter worden geen zin heeft.', 'Hem verslaat ge niet in een dag. Wel met elke dag een klein beetje beter.', 'Begin klein: hak 5 stukken hout in het bos, ten westen van het dorp. Ga bij een boom staan en druk op E.'],
  busy: 'Het bos ligt in het westen. Vijf stukken hout, meer vraag ik niet.',
  outro: ['Vijf stukken. Gisteren kon ge dat nog niet.', 'Praat met Greta en Wout. Zij leren u smeden en vissen. En als ge durft: de slijmen in de velden wachten.'],
  rew: { xp: { hout: 60 } } });
defQuest({ id: 'q2', giver: 'wout', name: 'Vuur en vis', pre: ['q1'], obj: [{ k: 'make:garnaal', n: 3, l: 'Garnalen gekookt' }],
  intro: ['Ha, de nieuwe. Een lege maag vecht niet.', 'Vang garnalen aan de noordkant van het meer, ten zuiden van hier. Kook ze daarna op het kampvuur hiernaast.', 'Eten geneest u onderweg. Klik erop in uw tas, of druk op F.'],
  busy: 'Drie gekookte garnalen. Verbrande tellen niet.',
  outro: ['Ruikt goed. Hier, neem er nog een paar mee voor onderweg.', 'Vanaf Vissen 10 bijt de forel, aan de oostkant van het meer.'],
  rew: { xp: { vis: 80, kook: 80 }, items: { garnaal: 5 } } });
defQuest({ id: 'q3', giver: 'greta', name: 'Brons', pre: ['q1'], obj: [{ k: 'gear:wep', n: 1, l: 'Bronzen wapens gesmeed' }],
  intro: ['Met dat oefenwapen komt ge niet ver.', 'Mijn kopererts in de groeve, ten noordoosten. Smelt het tot staven in mijn oven en smeed bronzen wapens op het aambeeld.', 'Ge hebt 3 staven en 2 stukken hout nodig. Elke staaf kost 2 erts.'],
  busy: 'Kopererts uit de groeve, staven uit de oven, wapens op het aambeeld.',
  outro: ['Dat is al een echt wapen. Voelt ge het verschil?', 'Een harnas kan ook. Daarvoor heb ik slijm nodig als lijm, van de slijmen in de velden.'],
  rew: { xp: { smid: 100 } } });
defQuest({ id: 'q4', giver: 'sato', name: 'Slijmplaag', pre: ['q1'], obj: [{ k: 'kill:slime', n: 8, l: 'Slijmen verslagen' }],
  intro: ['De velden rond het dorp zitten vol slijmen. Traag, kleverig, ze gaan nergens heen. Zoals alles hier.', 'Versla er 8. Wissel van wapen met 1, 2 en 3: zwaard, boog en staf trainen elk hun eigen skill.'],
  busy: 'Acht slijmen. Ze zitten in de velden ten westen van het dorp.',
  outro: ['Ge wordt sterker. Niet omdat ge talent hebt, maar omdat ge terugkomt.'],
  rew: { xp: { def: 120 } } });
defQuest({ id: 'q5', giver: 'greta', name: 'IJzer', pre: ['q3'], obj: [{ k: 'gear:wep', n: 2, l: 'IJzeren wapens gesmeed' }],
  intro: ['Brons is een begin. IJzer is een statement.', 'IJzererts vindt ge achteraan in de groeve, vanaf Mijnbouw 10. Pas op voor de vleermuizen.', 'Ge hebt Smeden 12 nodig, plus 4 ijzeren staven en 3 stukken eikenhout. Eiken staan diep in het bos, vanaf Houthakken 10.'],
  busy: 'IJzeren wapens: Smeden 12, 4 ijzeren staven en 3 eikenhout.',
  outro: ['Kijk nu. Daarmee kunt ge de ruïnes in.'],
  rew: { xp: { smid: 300 } } });
defQuest({ id: 'q6', giver: 'sato', name: 'De ruïnes', pre: ['q4', 'q5'], obj: [{ k: 'kill:skel', n: 6, l: 'Skeletten verslagen' }],
  intro: ['In het oosten liggen de ruïnes. Daar zit de troonzaal van Koning Stilstand, achter een poort.', 'Zijn skeletten bewaken ze. Versla er 6, dan krijg ik de poort open. Neem eten mee.'],
  busy: 'Zes skeletten, in de ruïnes ten oosten van het dorp.',
  outro: ['De poort is open.', 'Wat daarachter zit, heeft dit dorp jaren klein gehouden.'],
  rew: { xp: { def: 300 }, flags: { poort_troonzaal: true } } });
defQuest({ id: 'q7', giver: 'sato', name: 'Koning Stilstand', pre: ['q6'], obj: [{ k: 'kill:boss', n: 1, l: 'Koning Stilstand verslagen' }],
  intro: ['Hij zal u zeggen dat het goed genoeg is. Dat ge kunt stoppen.', 'Luister niet. Ga door de poort in het zuiden van de ruïnes en maak er een einde aan.'],
  busy: 'De troonzaal ligt in het zuiden van de ruïnes.',
  outro: ['Het is gedaan. Het dorp beweegt weer.', 'Maar ge weet het ondertussen: klaar zijt ge nooit. Morgen weer 1% beter.'],
  rew: { xp: {}, win: true } });

// First-time hint when a game starts.
on('game:start', () => { if (!game.S.q.q1) log('Praat met Meester Sato. Loop ernaartoe en druk op E.'); });
