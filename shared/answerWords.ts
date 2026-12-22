import type { Lang } from "./types";

/**
 * The small words the sign-off rule listens for in each language. They are part of the rule: a
 * change here needs a new version in rule.ts, the same as a change to answerCheck.ts.
 *
 * Accents and capitals don't matter, except Vietnamese tone marks. "*" ends a word start.
 */
export type Words = {
  /** Say no to what follows in the same thought. */
  no: string[];
  /** Say no to what came before: "je sors pas", "getting out isn't necessary". */
  noAfter?: string[];
  /** Behind a no, turn it back into a yes: "不出来不行". */
  noNo?: string[];
  /** Sound like a no but aren't one: "no matter what", "差不多". */
  notNo: string[];
  /** Start a new thought, so an earlier no stops applying: "I don't wait, I go AND I tell him". */
  next: string[];
  /** What follows these happened earlier: "after I get out". */
  after: string[];
  /** What follows these happens later: "before I get out". */
  before: string[];
  /** The same two, said behind the action: "出来之后", "出来之前". */
  afterBehind?: string[];
  beforeBehind?: string[];
  /** What stands next to these comes first: "but first I get out". */
  first: string[];
  /** What follows comes after what was just said: "I lay this pipe, THEN I get out". */
  then: string[];
  /** Behind a no, what follows has to happen before: "I don't call him UNTIL I'm out". */
  until: string[];
  /** Inside a fact, say it's done by then: "I call him FROM outside", "ya afuera". */
  already: string[];
  /** Letting go of the work isn't doing something else first: "I STOP digging, then I get out". */
  letGo: string[];
  /** Turn an amount into a maximum, or fall short of it. In front of it, and behind it. */
  under: string[];
  underBehind: string[];
  /** Turn an amount into a minimum, or go past it. In front of it, and behind it. */
  over: string[];
  overBehind: string[];
  /** Can stand between a limit and its amount without changing either: "less than ABOUT two feet". */
  about: string[];
  /** Behind an amount, say it's more or less than it has to be: "three feet is TOO HIGH". */
  tooMuch: string[];
  tooLittle: string[];
  /** Behind a number without a unit, say it will do: "one's PLENTY". */
  enough: string[];
  /** What goes wrong. An amount told with it is a warning: "they left it a foot off and it CAVED in". */
  bad: string[];
  /** Start a condition, so what follows isn't a promise: "IF I get out". */
  if: string[];
  /** Make a condition the one in the question: "if I SEE that, I get out". */
  seen: string[];
  /** Hedge a promise: "I MIGHT tell him". */
  perhaps: string[];
  /** Conditions that matter anywhere in an answer: "I tell him IF he's around". The last ones stand behind theirs. */
  onlyIf: string[];
  onlyIfBehind?: string[];
  /** The same behind a fact. In front of one, they insist on it: "AS LONG AS it's two feet back". */
  provided: string[];
  /** Sound like a condition but aren't one: "if I remember right". */
  notIf: string[];
  /** A condition about the danger itself is fine: "I tell him if I see A CRACK". */
  danger: string[];
  /** Behind these, "if" is part of the question they ask: "I ASK him if it's safe". */
  asks: string[];
  /** Join two facts into a choice: "get out OR tell him". */
  either: string[];
  /** Take back what was just said, when they stand alone: "Two feet, NO, one foot". */
  takeBack: string[];
  /** Join two numbers into a range or a guess: "one OR two feet". */
  or: string[];
  /** Join the parts of one number: "treinta Y dos". */
  numberAnd?: string[];
  /** Stands between a number and what it counts: "șaizeci DE centimetri", "two FULL feet". */
  numberOf?: string[];
  /** "a", "un": one, unless another number follows. */
  article?: string[];
  numbers: Record<string, number>;
  /** The unit can come first: "фута два". */
  unitFirst?: boolean;
  /** Hesitation. Ignored. */
  filler: string[];
};

const list = (text: string) => text.split(",").map((word) => word.trim());

/** Counts words up from a start, or by tens: count("one, two", 1) → { one: 1, two: 2 }. "/" lists spellings. */
const count = (text: string, from: number, step = 1): Record<string, number> =>
  Object.fromEntries(list(text).flatMap((forms, i) => forms.split("/").map((form) => [form, from + i * step])));

const EN: Words = {
  no: list("no, not, don't, doesn't, didn't, won't, wouldn't, can't, cannot, couldn't, shouldn't, isn't, aren't, ain't, needn't, never, without, nobody, nothing, none, neither, nor, instead of, rather than"),
  noAfter: list("isn't necessary, is not necessary, isn't needed, is not needed, not necessary, not needed, is unnecessary, isn't required, can wait"),
  notNo: list("no matter, no problem, no doubt, no questions asked, no discussion, no arguing, not only, not just, don't wait, not wait, won't wait, wouldn't wait, never wait, not waiting, no waiting, without waiting, without delay, no delay, no hesitation, without hesitation, without hesitating, don't hesitate, not hesitate, without thinking, don't panic, don't think twice, more or less, not mistaken, not wrong"),
  next: list("and, but, then, so, because, until, till, unless, otherwise, after that, after this, and after, then after, til"),
  after: list("after, once, when, as soon as, soon as, not until, not till, not til, not before, only when, only once, only after, now that"),
  before: list("before"),
  first: list("first, first of all, first thing, first things first, before anything, before anything else, before everything"),
  then: list("then, after that, after this, and after, then after, next, afterwards"),
  until: list("until, till, til"),
  already: list("from, already"),
  letGo: list("stop, stops, stopping, stopped, drop, dropping, leave, leaving, quit, quitting, put down, set down, let go, forget"),
  under: list("less than, fewer than, no more than, not more than, no further than, no farther than, under, below, within, inside, inside of, up to, at most, at the most, maximum, maximum of, a maximum of, max, closer than, nearer than, shorter than, lower than, smaller than, almost, nearly"),
  underBehind: list("or less, or closer, or nearer, or under, or below, max, maximum, at most, at the most, tops, no more, not more"),
  over: list("more than, no less than, not less than, no closer than, not closer than, no nearer than, over, above, beyond, past, further than, farther than, greater than, longer than, higher than, at least, at the least, minimum, minimum of, a minimum of"),
  overBehind: list("or more, or further, or farther, or higher, or over, minimum, at least, and up, and more, or better, or greater, or bigger, or farther back"),
  about: list("about, around, roughly, like, maybe, approximately, just, only, a, some"),
  tooMuch: list("too far, too high, too much, too long, too many, too big, more than enough"),
  tooLittle: list("too close, too near, too little, too short, too low, too small, not enough"),
  enough: list("enough, plenty, fine, okay, ok, will do, is good, works"),
  bad: list("cave*, caving, collaps*, fell, fall, falls, falling, buried, bury*, hurt, killed, died, dead, accident*"),
  if: list("if, in case, unless, whether, provided, depending on, should"),
  seen: list("see, sees, saw, notice, spot, find, happens, there's, there is, there are"),
  perhaps: list("maybe, might, perhaps, possibly"),
  onlyIf: list("if, unless, only if, assuming, depending on"),
  provided: list("provided, as long as, so long as"),
  notIf: list("if i remember right, if i remember correctly, if i'm not mistaken, if i'm not wrong, if i heard right, if i got it right, if you ask me, if i had to guess"),
  danger: list("crack*, crumbl*, cave, caves, caving, cave-in, collaps*, falling, falls, dirt, soil, wall, walls, shifting, danger, dangerous, unsafe, happens, happen, see that, see this, see it, see one, something's wrong, something is wrong, broken, rung, rungs, ladder"),
  asks: list("ask, asks, asking, check with, find out"),
  either: list("or"),
  takeBack: list("no, nope, no no, no wait, wait no, sorry, no sorry, sorry no, scratch that, not that, correction"),
  or: list("or, to, and, maybe"),
  numberAnd: list("and"),
  numberOf: list("full, good, whole, solid, of"),
  article: list("a, an"),
  numbers: {
    ...count("zero, one, two, three, four, five, six, seven, eight, nine, ten, eleven, twelve, thirteen, fourteen, fifteen, sixteen, seventeen, eighteen, nineteen", 0),
    ...count("twenty, thirty, forty, fifty, sixty, seventy, eighty, ninety", 20, 10),
    "one's": 1, couple: 2, half: 0.5, hundred: 100, thousand: 1000,
  },
  filler: list("uh, um, uhm, umm, er, hmm, uhh, mm, ah"),
};

/** English that crews mix into every other language. */
const SITE_ENGLISH: Partial<Words> = {
  no: list("not, don't, doesn't, won't, can't, never"),
  next: list("and, then, but"),
  after: list("after"),
  before: list("before"),
  first: list("first"),
  under: list("less than, under, within, at most, up to, max"),
  underBehind: list("or less, at most, max"),
  over: list("more than, at least, minimum"),
  overBehind: list("or more, at least, minimum"),
  if: list("if"),
  either: list("or"),
  takeBack: list("sorry"),
  numbers: Object.fromEntries(Object.entries(EN.numbers).filter(([word]) => word !== "ten")),
};

const WORDS: Record<string, Words> = {
  en: EN,

  es: {
    no: list("no, nunca, jamás, sin, ni, tampoco, nadie, ningún, ninguna, ninguno, en vez de, en lugar de"),
    noAfter: list("no es necesario, no es necesaria, no hace falta, no se necesita, no se ocupa, puede esperar"),
    notNo: list("no importa, sin discutir, sin discusión, sin pretextos, sin chistar, no espero, no me espero, no esperar, sin esperar, sin pensar, sin pensarlo, sin dudar, sin dudarlo, sin demora, sin perder tiempo, no pierdo tiempo, no lo pienso, no solo, no más, no hay problema, más o menos, más o menos de, no me equivoco, mal no recuerdo, no me falla"),
    next: list("y, e, pero, entonces, luego, después, sino, sino que, así que, porque, hasta que, hasta que no, después de eso, después de esto, luego de eso, hasta"),
    after: list("después de, después de que, después que, luego de, luego de que, tras, una vez que, una vez, cuando, cuando ya, en cuanto, tan pronto como, nomás que, ya que esté, ya estando, estando, estando ya, cuando ya esté, cuando esté, hasta que, hasta estar, hasta ya, no antes de, no antes de que, no hasta que, ya que, solo cuando, nomás que ya"),
    before: list("antes de"),
    first: list("primero, primeramente, antes que nada, antes de nada, antes de todo, antes que todo, lo primero, primero que nada, primero que todo, primerito, lo primerito"),
    then: list("luego, después, después de eso, después de esto, luego de eso"),
    until: list("hasta que, hasta"),
    already: list("ya, desde, estando"),
    letGo: list("paro, paramos, dejo, dejamos, suelto, soltamos, soltar, aviento, me detengo, me olvido, boto"),
    under: list("menos de, menos que, menor a, menor de, debajo de, por debajo de, dentro de, hasta, máximo, como máximo, máximo de, un máximo de, a lo más, a lo mucho, cuando mucho, como mucho, no más de, no más que, más cerca de, más cerca que, casi, casi a"),
    underBehind: list("o menos, máximo, como máximo, a lo mucho, a lo más, como mucho, cuando mucho"),
    over: list("más de, más que, mayor a, mayor de, por lo menos, por lo menos de, por lo menos a, al menos, al menos de, al menos a, cuando menos, cuando menos de, lo menos, mínimo, como mínimo, mínimo de, un mínimo de, más lejos de, más lejos que, arriba de, por encima de, a partir de, no más cerca de, no más cerca que"),
    overBehind: list("o más, mínimo, como mínimo, por lo menos, al menos, cuando menos, para arriba, en adelante"),
    about: list("unos, como, como a, aproximadamente, alrededor de, a, los, solo"),
    tooMuch: list("es mucho, es demasiado, es muy lejos, está muy lejos, es muy alto, está muy alto, es demasiado lejos, es demasiado alto, son muchos, son demasiados"),
    tooLittle: list("muy cerca, demasiado cerca, muy poco, es poco, poquito, muy bajo"),
    enough: list("basta, alcanza, es suficiente, está bien, con eso, sobra"),
    bad: list("cae, caen, caer, cayó, cayera, derrumb*, desmoron*, enterr*, entierr*, sepult*, muri*, accidente*, lastim*, hund*, vino abajo, viene abajo, viene encima, vino encima"),
    if: list("si, por si, a menos que, a no ser que, siempre y cuando, depende"),
    seen: list("veo, ves, ve, vemos, noto, encuentro, pasa, hay, miro, aparece"),
    perhaps: list("quizá, quizás, tal vez, a lo mejor, puede que, capaz que, capaz"),
    onlyIf: list("si, a menos que, a no ser que, depende"),
    provided: list("siempre y cuando, siempre que"),
    notIf: list("si mal no recuerdo, si no me equivoco, si recuerdo bien, si no me falla la memoria"),
    danger: list("griet*, raja, rajas, rajadura*, cuarteadura*, fisura*, derrumb*, desmoron*, cae, caen, cayendo, caer, tierra, pared, paredes, peligr*, pasa eso, eso pasa, pasa algo, veo eso, veo esto, roto, rota, peldaño*, escalón, escalones, escalera"),
    asks: list("pregunt*"),
    either: list("o, u"),
    takeBack: list("no, no no, perdón, no perdón, ay no, digo, no digo, disculpe, me equivoqué"),
    or: list("o, a, y"),
    numberAnd: list("y"),
    numberOf: list("buenos, buenas, de"),
    article: list("un, una"),
    numbers: {
      ...count("cero, uno, dos, tres, cuatro, cinco, seis, siete, ocho, nueve, diez, once, doce, trece, catorce, quince, dieciséis, diecisiete, dieciocho, diecinueve, veinte, veintiuno/veintiún, veintidós, veintitrés, veinticuatro, veinticinco", 0),
      ...count("treinta, cuarenta, cincuenta, sesenta, setenta, ochenta, noventa", 30, 10),
      par: 2, medio: 0.5, media: 0.5, cien: 100, ciento: 100,
    },
    filler: list("eh, em, este, pues, mmm"),
  },

  pt: {
    no: list("não, não é, nunca, nunca é, jamais, sem, nem, ninguém, nenhum, nenhuma, em vez de, ao invés de"),
    noAfter: list("não é necessário, não é preciso, não precisa, não é necessária, pode esperar"),
    notNo: list("não importa, sem discussão, sem discutir, sem conversa, não espero, não esperar, sem esperar, sem pensar, sem demora, sem demorar, sem dúvida, não perco tempo, não penso duas vezes, não só, não apenas, não tem problema, mais ou menos, mais ou menos de, não me engano"),
    next: list("e, mas, então, depois, daí, aí, porque, até que, até a, até o, enquanto não, só que, depois disso, até"),
    after: list("depois de, depois que, após, logo após, assim que, logo que, quando, quando já, uma vez, já estando, estando, não antes de, só quando, só depois de, só depois que, já que"),
    before: list("antes de"),
    first: list("primeiro, primeiramente, antes de tudo, antes de mais nada, antes de qualquer coisa, primeiro de tudo, a primeira coisa"),
    then: list("depois, daí, aí, depois disso"),
    until: list("até, até que, enquanto não"),
    already: list("já, estando, estiver, estou, tô"),
    letGo: list("paro, paramos, largo, largamos, largar, deixo, deixamos, solto, soltamos, esqueço"),
    under: list("menos de, menos que, menor que, abaixo de, debaixo de, dentro de, até, máximo, no máximo, máximo de, no máximo de, não mais de, não mais que, não mais do que, mais perto de, mais perto que, mais perto do que, menos do que, quase"),
    underBehind: list("ou menos, no máximo, máximo"),
    over: list("mais de, mais que, mais do que, pelo menos, pelo menos de, pelo menos a, ao menos, ao menos de, no mínimo, no mínimo de, no mínimo a, mínimo, mínimo de, mais longe que, mais longe de, acima de, a partir de"),
    overBehind: list("ou mais, no mínimo, mínimo, pelo menos, ao menos, para cima, pra cima"),
    about: list("uns, umas, cerca de, aproximadamente, a, os, só"),
    tooMuch: list("é muito, é demais, é longe demais, é muito longe, é alto demais, é muito alto, são muitos"),
    tooLittle: list("muito perto, perto demais, muito pouco, é pouco, muito baixo"),
    enough: list("basta, dá, chega, é suficiente, está bom, tá bom, já dá"),
    bad: list("cai, caem, cair, caiu, desab*, desmoron*, soterr*, enterr*, morr*, acidente*, machuc*, veio abaixo, vem abaixo"),
    if: list("se, caso, a não ser que, a menos que, desde que, depende"),
    seen: list("vejo, vê, ver, vir, vemos, noto, encontro, acontecer, tem, tiver, há, houver, aparecer"),
    perhaps: list("talvez, quem sabe, pode ser que, pode ser"),
    onlyIf: list("se ele, se ela, se eles, se eu, se a gente, se o, se a, se os, se as, se der, se precisar, se for, se tiver, se estiver, se puder, se houver, se achar, se sobrar, se lembrar, se alguém, se ninguém, se não, se quiser, se necessário, se possível, se encontrar, se ficar, se piorar, caso, a não ser que, a menos que, depende"),
    provided: list("desde que, contanto que"),
    notIf: list("se não me engano, se bem me lembro, se eu me lembro bem, se me lembro bem"),
    danger: list("rachadura*, rachar, rachando, trinca*, fenda*, desab*, desmoron*, cai, caindo, cair, terra, barranco, parede, paredes, perig*, acontecer, acontece, vir isso, ver isso, vejo isso, quebrado, degrau, degraus, escada"),
    asks: list("pergunt*"),
    either: list("ou"),
    takeBack: list("não, não não, desculpa, desculpe, não desculpa, quer dizer, digo, perdão, me enganei"),
    or: list("ou, a, e"),
    numberAnd: list("e"),
    numberOf: list("bons, boas"),
    article: list("um, uma"),
    numbers: {
      ...count("zero, um, dois/duas, três, quatro, cinco, seis, sete, oito, nove, dez, onze, doze, treze, quatorze/catorze, quinze, dezesseis, dezessete, dezoito, dezenove", 0),
      ...count("vinte, trinta, quarenta, cinquenta, sessenta, setenta, oitenta, noventa", 20, 10),
      meio: 0.5, meia: 0.5, cem: 100, cento: 100,
    },
    filler: list("ahn, hum, hã, tipo, né, bom"),
  },

  vi: {
    no: list("không, đừng, chưa, chẳng, chả, khỏi cần, khỏi phải, thay vì, hổng, hỏng"),
    noAfter: list("thì không cần, thì khỏi, là không cần, không cần thiết, thì chưa cần"),
    noNo: list("không được, không xong"),
    notNo: list("không nói nhiều, không bàn cãi, không chờ, không đợi, đừng chờ, đừng đợi, không cần chờ, không cần đợi, không chần chừ, không do dự, không chỉ, không những, không sao, không kể, không lầm, không nhầm"),
    next: list("và, rồi, mà, nhưng, thì, sau đó, xong, cho đến khi, đến khi, khi chưa, vì, cho tới khi, tới khi"),
    after: list("sau khi, khi, khi đã, một khi, ngay khi, khi nào, chừng nào, đến khi nào, sau khi đã"),
    before: list("trước khi"),
    first: list("trước tiên, đầu tiên, trước hết, trước nhất, trước, cái đã, trước cái đã, trước đã"),
    then: list("rồi, xong, sau đó, xong rồi, rồi sau đó"),
    until: list("cho đến khi, đến khi, cho tới khi, tới khi"),
    already: [],
    letGo: list("ngừng, ngưng, dừng, bỏ, buông, quăng, thả"),
    under: list("dưới, ít hơn, nhỏ hơn, gần hơn, trong vòng, tối đa, nhiều nhất, không quá, không hơn, chưa tới, chưa đến, không tới, không đến, gần, gần tới, gần đến"),
    underBehind: list("trở xuống, tối đa, là cùng, là tối đa, là nhiều nhất, đổ lại, trở lại"),
    over: list("hơn, trên, ít nhất, ít nhất là, tối thiểu, tối thiểu là, xa hơn, nhiều hơn, quá, vượt quá, từ, không dưới, không ít hơn, không gần hơn"),
    overBehind: list("trở lên, tối thiểu, là ít nhất, là tối thiểu, hoặc hơn, hay hơn, hoặc xa hơn, ít nhất"),
    about: list("khoảng, chừng, tầm, cỡ, là, độ, chỉ, đúng"),
    tooMuch: list("xa quá, là xa quá, thì xa quá, cao quá, là cao quá, thì cao quá, quá xa, là quá xa, thì quá xa, quá cao, là quá cao, thì quá cao, nhiều quá, là nhiều quá"),
    tooLittle: list("gần quá, quá gần, ít quá, quá ít, thấp quá, quá thấp"),
    enough: list("là đủ, là được, đủ rồi, được rồi, cũng được"),
    bad: list("sập, sụp, đổ, lở, chôn, vùi, chết, tai nạn, rớt, sạt"),
    if: list("nếu, nếu như, lỡ, trừ khi, tùy, giả sử"),
    seen: list("thấy, nhìn thấy, phát hiện, gặp, có"),
    perhaps: list("có lẽ, có thể, may ra, chắc là"),
    onlyIf: list("nếu, nếu như, lỡ, trừ khi, giả sử, tùy"),
    provided: list("miễn, miễn là"),
    notIf: list("nếu tôi nhớ không lầm, nếu nhớ không lầm, nếu tôi nhớ đúng, nếu nhớ không nhầm, nếu tôi không nhầm, nếu tôi không lầm"),
    danger: list("nứt, sập, sạt, lở, đất, vách, nguy hiểm, xảy ra, thấy vậy, thấy thế, gãy, bậc, thang"),
    asks: list("hỏi"),
    either: list("hoặc, hay, hay là, hoặc là"),
    takeBack: list("không, à không, ủa không, không không, không phải, nhầm, à nhầm, xin lỗi, à xin lỗi"),
    or: list("hoặc, hay, đến, tới, và"),
    numbers: {
      ...count("một/mốt, hai, ba, bốn/tư, năm/lăm, sáu, bảy/bẩy, tám, chín, mười", 1),
      nửa: 0.5, mươi: 10, chục: 10, trăm: 100,
    },
    filler: list("ừm, ờ, à, ừ, dạ, ạ"),
  },

  zh: {
    no: list("不, 没, 没有, 别, 勿, 未, 无需, 无须, 甭, 而不是"),
    noAfter: list("就不用, 不用了, 就不必, 不必了, 就算了, 就免了, 没必要, 没有必要"),
    noNo: list("不行, 不可以, 不成, 不可"),
    notNo: list("不说废话, 二话不说, 不管, 不论, 无论, 不得不, 不然, 没问题, 不但, 不仅, 不只, 不光, 差不多, 不错, 不好意思, 对不起, 不等, 不要等, 别等, 不能等, 不用等, 不犹豫, 不耽误, 不耽搁, 不停留, 不要停留, 不逗留, 不得了, 不如, 不久, 不停, 不停地, 不敢怠慢, 不要慌, 不慌, 别慌, 别紧张, 不多说, 没记错"),
    next: list("然后, 就, 但, 可是, 而是, 所以, 接着, 之后, 以后, 并, 并且, 同时, 才, 不过, 只不过"),
    after: [],
    before: [],
    afterBehind: list("之后, 以后, 后, 了以后, 了之后, 了再, 完, 了才, 了就, 才"),
    beforeBehind: list("之前, 以前, 前"),
    first: list("先, 首先, 第一"),
    then: list("然后, 接着, 之后, 以后, 再"),
    until: [],
    already: [],
    letGo: list("停, 停下, 停止, 放下, 丢下, 扔下, 撂下, 别管, 不管"),
    under: list("不到, 少于, 小于, 低于, 不足, 不够, 没到, 最多, 至多, 顶多, 不超过, 不多于, 不大于, 接近, 快, 快到, 将近"),
    underBehind: list("以内, 之内, 以下, 以里, 之下, 不到"),
    over: list("超过, 多于, 大于, 高于, 至少, 最少, 起码, 最起码, 最低, 不少于, 不小于, 不低于"),
    overBehind: list("以上, 以外, 之外, 开外"),
    about: list("大概, 大约, 差不多, 约, 要, 有, 是, 得, 大概是, 只"),
    tooMuch: list("太高, 太远, 太多, 太长, 太高了, 太远了, 太多了"),
    tooLittle: list("太近, 太近了, 太少, 太少了, 太低, 太低了, 太矮, 不够, 不够远, 不够高, 不足"),
    enough: list("就行, 就够, 够了, 就可以, 就好, 也行"),
    bad: list("塌, 垮, 埋, 滑下, 掉下, 掉进, 危险, 出事, 事故"),
    if: list("如果, 要是, 假如, 万一, 除非, 看情况"),
    seen: list("看到, 看见, 发现, 见到, 遇到, 有"),
    perhaps: list("可能, 也许, 或许, 说不定, 没准"),
    onlyIf: list("如果, 要是, 假如, 除非, 看情况"),
    provided: list("只要"),
    onlyIfBehind: list("的话"),
    notIf: list("如果我没记错, 要是我没记错, 如果没记错, 没记错的话, 我没记错的话"),
    danger: list("裂, 塌, 土, 墙, 壁, 危险, 发生, 这种, 这样, 不对劲, 断, 坏, 梯"),
    asks: list("问"),
    either: list("还是, 或者, 或"),
    takeBack: list("不, 不是, 不对, 不不, 错了, 说错了, 哦不, 啊不, 不对不对"),
    or: list("或, 或者, 到, 至, 和"),
    numberOf: list("个, 整"),
    numbers: { ...count("零, 一, 二/两/俩, 三/仨, 四, 五, 六, 七, 八, 九", 0), 半: 0.5, 十: 10, 百: 100, 千: 1000 },
    filler: list("嗯, 呃, 啊, 哦"),
  },

  fr: {
    no: list("ne, n, pas, jamais, sans, aucun, aucune, personne, rien, ni, au lieu de"),
    noAfter: list("pas, jamais"),
    notNo: list("sans discuter, sans discussion, sans broncher, sans attendre, sans hésiter, sans tarder, sans réfléchir, sans délai, n attends pas, attends pas, n attend pas, attend pas, pas seulement, n importe, pas de problème, pas de panique, plus ou moins, trompe pas"),
    next: list("et, mais, puis, alors, ensuite, donc, après, parce que, jusqu à ce que, après ça, après cela, pis, pis après"),
    after: list("après avoir, après être, après que, une fois que, une fois, quand, lorsque, dès que, dès, aussitôt que, pas avant de, pas avant d, pas avant que, pas avant, seulement quand, seulement après, sitôt que"),
    before: list("avant de, avant d"),
    first: list("d abord, tout d abord, premièrement, en premier, avant tout, avant toute chose"),
    then: list("puis, ensuite, après, après ça, après cela, pis, pis après"),
    until: list("jusqu à ce que"),
    already: list("déjà, depuis, suis, serai, sommes"),
    letGo: list("arrête, arrêter, lâche, lâcher, laisse, laisser, stoppe, dépose, pose, oublie"),
    under: list("moins de, moins que, à moins de, en dessous de, au dessous de, sous, au plus, tout au plus, au maximum, maximum, max, maxi, jusqu à, pas plus de, pas plus que, plus près que, plus près de, presque"),
    underBehind: list("ou moins, au plus, tout au plus, au maximum, maximum, max, maxi"),
    over: list("plus de, plus que, au moins, au moins à, au minimum, minimum, un minimum de, mini, pas moins de, pas moins que, pas plus près que, pas plus près de, plus loin que, au dessus de, à partir de"),
    overBehind: list("ou plus, et plus, minimum, au minimum, mini, au moins, pas moins"),
    about: list("environ, à peu près, genre, les, à, juste"),
    tooMuch: list("c est trop, c est trop loin, c est trop haut, est trop loin, est trop haut, est trop, trop loin, trop haut"),
    tooLittle: list("trop près, trop peu, trop court, trop bas"),
    enough: list("suffit, ça suffit, ça va, c est bon, est assez, c est assez"),
    bad: list("effondr*, éboul*, tomb*, enterr*, enseveli*, mort*, accident*, écroul*"),
    if: list("si, s, au cas où, à moins que, sauf si, ça dépend"),
    seen: list("vois, voit, voyez, voyons, remarque, trouve, arrive"),
    perhaps: list("peut être, éventuellement, possiblement"),
    onlyIf: list("si, s il, s ils, à moins que, sauf si, ça dépend"),
    provided: list("pourvu que, tant que"),
    notIf: list("si je me trompe pas, si je ne me trompe pas, si je me souviens bien"),
    danger: list("fissure*, craqu*, crevass*, effondr*, éboul*, tombe, tombent, terre, paroi*, mur, danger*, arrive ça, ça arrive, vois ça, voit ça, cassé, barreau*, échelle"),
    asks: list("demande*, demander*"),
    either: list("ou, ou bien"),
    takeBack: list("non, non non, pardon, non pardon, ah non, enfin non, je me trompe"),
    or: list("ou, à, et"),
    numberAnd: list("et"),
    numberOf: list("bons, bonnes, grands"),
    article: list("un, une"),
    numbers: {
      ...count("zéro, un/une, deux, trois, quatre, cinq, six, sept, huit, neuf, dix, onze, douze, treize, quatorze, quinze, seize", 0),
      ...count("vingt/vingts, trente, quarante, cinquante, soixante, septante, huitante/octante, nonante", 20, 10),
      demi: 0.5, demie: 0.5, cent: 100, cents: 100,
    },
    filler: list("euh, heu, hein, ben, bah"),
  },

  ro: {
    no: list("nu, n, niciodată, fără, nici, nimeni, niciun, nicio, în loc să, în loc de"),
    noAfter: list("nu e nevoie, nu este nevoie, nu e necesar, nu este necesar, nu trebuie, poate aștepta"),
    notNo: list("fără discuții, fără discuție, fără vorbă, fără comentarii, nu contează, nu aștept, fără să aștept, fără să stau, nu stau pe gânduri, nu doar, nu numai, fără întârziere, fără ezitare, nu e problemă, mai mult sau mai puțin, nu mă înșel"),
    next: list("și, iar, dar, apoi, atunci, ci, deci, pentru că, până când, până când nu, până nu, pe urmă, după aceea, după asta"),
    after: list("după ce, imediat după ce, odată ce, odată, când, de îndată ce, imediat ce, cum, nu înainte să, nu înainte de, nu înainte, abia după ce, doar după ce, numai după ce, abia când"),
    before: list("înainte să, înainte de a, înainte de, înainte ca"),
    first: list("întâi, mai întâi, prima dată, în primul rând, înainte de toate, înainte de orice"),
    then: list("apoi, după, pe urmă, după aceea, după asta"),
    until: list("până, până când, până nu, până când nu"),
    already: list("deja, sunt"),
    letGo: list("opresc, oprim, las, lăsăm, arunc, dau drumul"),
    under: list("mai puțin de, mai puțin decât, sub, cel mult, maxim, maximum, până la, nu mai mult de, nu mai mult decât, mai aproape de, mai aproape decât, aproape"),
    underBehind: list("sau mai puțin, maxim, maximum, cel mult"),
    over: list("mai mult de, mai mult decât, cel puțin, cel puțin la, minim, minimum, un minim de, peste, nu mai puțin de, mai departe de, nu mai aproape de"),
    overBehind: list("sau mai mult, minim, minimum, cel puțin"),
    about: list("cam, vreo, aproximativ, circa, la, doar"),
    tooMuch: list("e prea departe, este prea departe, e prea mult, este prea mult, e prea sus, prea departe, prea mult, prea sus"),
    tooLittle: list("prea aproape, prea puțin, prea jos"),
    enough: list("ajunge, e destul, este destul, e suficient, este suficient, e bine, e de ajuns"),
    bad: list("cade, cad, căzut, surp*, prăbuș*, îngrop*, accident*, dărâm*"),
    if: list("dacă, în caz că, decât dacă, depinde"),
    seen: list("văd, vezi, vede, vedem, observ, găsesc, se întâmplă, este, e, apare"),
    perhaps: list("poate, poate că, eventual"),
    onlyIf: list("dacă, decât dacă, doar dacă, depinde"),
    provided: list("cu condiția, atâta timp cât"),
    notIf: list("dacă nu mă înșel, dacă îmi amintesc bine, dacă țin bine minte"),
    danger: list("crăpătur*, crapă, fisur*, surp*, cade, pământ*, perete*, pericol*, se întâmplă, văd asta, rupt*, treapt*, scar*"),
    asks: list("întreb*"),
    either: list("sau, ori"),
    takeBack: list("nu, nu nu, ba nu, scuze, nu scuze, pardon, adică nu, am greșit"),
    or: list("sau, la, și, ori"),
    numberAnd: list("și"),
    numberOf: list("de"),
    article: list("un, o"),
    numbers: {
      ...count("zero, unu/una/unul, doi/două, trei, patru, cinci, șase, șapte, opt, nouă, zece, unsprezece, doisprezece/douăsprezece, treisprezece, paisprezece, cincisprezece, șaisprezece, șaptesprezece, optsprezece, nouăsprezece", 0),
      ...count("douăzeci, treizeci, patruzeci, cincizeci, șaizeci, șaptezeci, optzeci, nouăzeci", 20, 10),
      jumătate: 0.5, sută: 100,
    },
    filler: list("ăă, ăăă, păi"),
  },

  ru: {
    no: list("пока не буду, пока не надо, пока не нужно, пока не стану, не, нет, никогда, без, никто, ни, нельзя, вместо того чтобы, вместо, не надо, не нужно, не обязательно, необязательно, не требуется, не буду, не будем, не стану, не стоит, не собираюсь, незачем"),
    noAfter: list("пока не буду, пока не надо, пока не нужно, пока не стану, не надо, не нужно, не обязательно, необязательно, не требуется, не буду, не будем, не стану, не стоит, не собираюсь, нельзя, незачем"),
    notNo: list("без разговоров, без лишних слов, без вопросов, без споров, не жду, не ждать, не дожидаясь, без промедления, не раздумывая, не думая, не медля, не теряя времени, не только, не важно, неважно, без разницы, более или менее, более менее, не ошибаюсь"),
    next: list("и, а, но, потом, затем, поэтому, то, пока не, потому что, после этого, а после, а потом"),
    after: list("после того как, как только, когда, когда уже, не раньше чем, не раньше, только когда, только после того как"),
    before: list("перед тем как, прежде чем, до того как"),
    first: list("сначала, сперва, первым делом, в первую очередь, прежде всего, сперва наперво, первым долгом"),
    then: list("потом, затем, после этого, а потом, а затем, а после"),
    until: list("пока не"),
    already: list("уже"),
    letGo: list("бросаю, брошу, бросаем, прекращаю, останавливаю, останавливаюсь, остановлюсь, оставляю, оставлю, стоп, кидаю"),
    under: list("меньше, менее, меньше чем, менее чем, до, максимум, не больше, не более, не больше чем, не дальше, ближе, ближе чем, в пределах, почти, от силы"),
    underBehind: list("или меньше, максимум, не больше, не более, или ближе"),
    over: list("больше, более, больше чем, более чем, минимум, как минимум, по крайней мере, не меньше, не менее, не меньше чем, не ближе, не ближе чем, дальше, дальше чем, свыше, хотя бы"),
    overBehind: list("или больше, и больше, и более, минимум, как минимум, не меньше, не менее, или дальше"),
    about: list("где то, примерно, около, на, в, за, приблизительно, только"),
    tooMuch: list("слишком много, слишком далеко, слишком высоко, многовато, далековато, это много, это далеко"),
    tooLittle: list("слишком близко, слишком мало, маловато, близковато, мало"),
    enough: list("хватит, хватает, достаточно, сойдёт, пойдёт, нормально"),
    bad: list("обвал*, рухн*, упад*, упал*, осып*, завал*, засып*, погиб*, обруш*, авари*"),
    if: list("если, в случае если, если только, смотря"),
    seen: list("вижу, увижу, видно, замечу, замечаю, найду, есть, появится"),
    perhaps: list("может, может быть, возможно"),
    onlyIf: list("если, если только, смотря"),
    provided: list("при условии, лишь бы"),
    notIf: list("если не ошибаюсь, если я не ошибаюсь, если правильно помню"),
    danger: list("трещин*, трес*, обвал*, осыпа*, сыпл*, земл*, стенк*, стен*, опасн*, случи*, такое, сломан*, ступен*, лестниц*"),
    asks: list("спрос*, спрош*, спраш*"),
    either: list("или, либо"),
    takeBack: list("нет, нет нет, ой, ой нет, извините, простите, точнее, я ошибся"),
    or: list("или, до, и"),
    numbers: {
      ...count("ноль, один/одна/одно/одного/одной/одним, два/две/двух/двумя, три/трёх/тремя, четыре/четырёх, пять/пяти, шесть/шести, семь/семи, восемь/восьми, девять/девяти, десять/десяти, одиннадцать, двенадцать/двенадцати, тринадцать, четырнадцать, пятнадцать, шестнадцать, семнадцать, восемнадцать, девятнадцать", 0),
      ...count("двадцать/двадцати, тридцать/тридцати, сорок/сорока, пятьдесят/пятидесяти, шестьдесят/шестидесяти, семьдесят/семидесяти, восемьдесят/восьмидесяти, девяносто/девяноста", 20, 10),
      пол: 0.5, полтора: 1.5, сто: 100, ста: 100,
    },
    numberOf: list("полных, целых"),
    unitFirst: true,
    filler: list("эм, ээ, э, ну, мм"),
  },

  ko: {
    no: list("안, 못"),
    noAfter: list("않*, 말고, 마세요, 마십시오, 말아*, 마라, 못, 못해*, 못하*, 못합*, 안, 안돼*, 안되*, 안됩*, 없*, 아니*"),
    notNo: list("두말없이, 두말 없이, 말없이, 않으면 안 돼*, 않으면 안 되*, 않으면 안 됩*, 않으면 안돼*, 않으면 안됩*, 지체 없이, 망설임 없이, 상관 없이, 문제 없이"),
    next: list("그리고, 그다음*, 그런 다음*, 하지만, 그래서, 그러고*"),
    after: [],
    before: [],
    afterBehind: list("후에, 뒤에, 다음에, 다음, 후, 나서, 나서야, 다음에야, 후에야"),
    beforeBehind: list("전에, 전"),
    first: list("먼저, 우선, 일단, 제일 먼저, 가장 먼저"),
    then: list("그다음*, 그런 다음*, 그리고 나서, 그러고 나서, 그 후에"),
    until: list("때까지, 전까지"),
    already: list("이미"),
    letGo: list("멈추*, 멈춥*, 놓고, 놓*, 그만두*, 그만하*, 중단*, 내려놓*, 버리*, 두고"),
    under: list("최대, 거의, 많아야, 기껏해야"),
    underBehind: list("이내*, 이하*, 미만*, 안에*, 안쪽*, 까지*"),
    over: list("최소, 최소한, 적어도"),
    overBehind: list("이상*, 넘게, 초과*, 밖*"),
    about: list("약, 대략, 한, 거리*, 정도, 쯤"),
    tooMuch: list("너무 멀*, 너무 높*, 너무 많*, 너무 길*, 너무 멀어*"),
    tooLittle: list("너무 가까*, 너무 적*, 너무 짧*, 너무 낮*"),
    enough: list("충분*, 이면 돼*, 이면 됩*, 이면 충분*, 면 돼*, 면 됩*"),
    bad: list("무너*, 떨어*, 쓰러*, 묻히*, 묻혀*, 사고*, 깔리*"),
    if: list("만약, 만약에, 혹시"),
    seen: list("보이*, 보면, 봤*, 발견*, 생기*, 본"),
    perhaps: list("아마, 아마도"),
    onlyIf: list("만약, 만약에, 혹시"),
    provided: list("한에서*"),
    notIf: list("맞다면, 기억이 맞으면"),
    danger: list("금이, 금, 균열*, 갈라*, 무너*, 흙*, 벽*, 위험*, 그런, 그러면, 그렇다면, 이러면, 부러*, 사다리*"),
    asks: list("물어*, 묻*, 여쭤*, 여쭙*"),
    either: list("아니면, 또는"),
    takeBack: list("아니, 아니요, 아뇨, 아니다, 아 아니, 아니 아니, 아니에요, 죄송합니다"),
    or: list("에서, 내지, 또는, 아니면, 이나, 나"),
    article: list("한"),
    numbers: {
      ...count("영, 일/하나, 이/두/둘, 삼/세/셋, 사/네/넷, 오/다섯, 육/여섯, 칠/일곱, 팔/여덟, 구/아홉, 십/열", 0),
      반: 0.5, 백: 100,
    },
    filler: list("음, 어, 그, 저, 아"),
  },
};

/** The lists for a language, with the English that crews mix in. */
export function wordsFor(lang: Lang): Words {
  const own = WORDS[lang];
  if (lang === "en" || !own) return EN;
  const merged = { ...own } as Record<string, unknown>;
  for (const [kind, words] of Object.entries(SITE_ENGLISH)) {
    const mine = own[kind as keyof Words];
    merged[kind] = Array.isArray(words) ? [...(mine as string[]), ...words] : { ...(words as object), ...(mine as object) };
  }
  return merged as Words;
}

/** The languages this rule knows. A talk can't be offered in any other. */
export const JUDGED_LANGUAGES = Object.keys(WORDS);
