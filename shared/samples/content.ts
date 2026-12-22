import type { SampleLang } from "../languages";

type PerLang<T> = Record<SampleLang, T>;

export type SamplePoint = { id: string; label: PerLang<string>; accept: PerLang<string[]> };
export type SampleQuestion = {
  id: string;
  covers: string;
  text: PerLang<string>;
  points: SamplePoint[];
  /** An answer that has to pass, and one that has to fail. Tests and the practice crew use both. */
  right: PerLang<string>;
  wrong: PerLang<string>;
};
export type Sample = {
  id: string;
  title: PerLang<string>;
  place: string;
  /** What the supervisor said, as the starting point for the talk. */
  spoken: string;
  hazards: string[];
  lines: { id: string; text: PerLang<string>; source?: string }[];
  questions: SampleQuestion[];
};

/** Words that mean "the person in charge", shared by both talks. */
const TELL: PerLang<string[]> = {
  en: [
    "supervisor", "supervisors", "foreman", "boss", "manager", "superintendent", "competent person",
    "report*", "tell someone", "tell somebody", "tell everyone", "let someone know", "notify", "warn*",
  ],
  es: [
    "supervisor*", "jefe", "jefa", "capataz", "encargado", "encargada", "mayordomo", "patron",
    "persona competente", "avis*", "report*", "le digo", "les digo",
  ],
  pt: [
    "supervisor*", "chefe", "encarregado", "encarregada", "mestre", "pessoa competente",
    "avis*", "report*", "comunic*", "relat*",
  ],
  vi: ["giám sát", "báo", "sếp", "quản lý", "đốc công", "người có thẩm quyền", "nói với"],
  zh: ["主管", "告诉", "报告", "工头", "老板", "领班", "班长", "通知", "负责人", "上报"],
};

export const TRENCH: Sample = {
  id: "trench",
  title: {
    en: "The trench by the east wall",
    es: "La zanja junto a la pared este",
    pt: "A vala perto da parede leste",
    vi: "Hào đào cạnh tường phía đông",
    zh: "东墙边的沟槽",
  },
  place: "East wall, 5 ft deep",
  spoken:
    "Okay, the trench by the east wall. The dirt pile is too close, keep everything two feet back. " +
    "Nobody goes in until it's been checked, and we check it again if it rains. Stay near the ladder, " +
    "and if you see a crack, get out first and then come find me.",
  hazards: ["Soil pile near the edge", "Cave-in risk", "One ladder out"],
  lines: [
    {
      id: "hello",
      text: {
        en: "Hi, I'm Yuzu. One minute on today's trench.",
        es: "Hola, soy Yuzu. Un minuto sobre la zanja de hoy.",
        pt: "Oi, eu sou o Yuzu. Um minuto sobre a vala de hoje.",
        vi: "Chào bạn, mình là Yuzu. Một phút về cái hào hôm nay.",
        zh: "大家好，我是柚子。用一分钟讲讲今天的沟槽。",
      },
    },
    {
      id: "edge",
      source: "29 CFR 1926.651(j)(2)",
      text: {
        en: "See that dirt pile? Keep dirt and tools at least two feet back from the edge, or they can fall in on you.",
        es: "¿Ve ese montón de tierra? Mantenga la tierra y las herramientas a por lo menos dos pies del borde, o le pueden caer encima.",
        pt: "Está vendo aquele monte de terra? Mantenha a terra e as ferramentas a pelo menos dois pés da borda, uns sessenta centímetros, senão podem cair em cima de você.",
        vi: "Bạn thấy đống đất kia không? Để đất và dụng cụ cách mép hào ít nhất hai feet, khoảng sáu mươi xăng-ti-mét, nếu không chúng có thể rơi trúng bạn.",
        zh: "看到那堆土了吗？土和工具要离沟边至少两英尺，大约六十厘米，不然会掉下来砸到你。",
      },
    },
    {
      id: "check",
      source: "29 CFR 1926.651(k)(1)",
      text: {
        en: "Nobody goes in until the competent person has checked the trench today. After rain, it gets checked again.",
        es: "Nadie entra hasta que la persona competente revise la zanja hoy. Si llueve, se revisa otra vez.",
        pt: "Ninguém entra até a pessoa competente inspecionar a vala hoje. Se chover, tem que inspecionar de novo.",
        vi: "Không ai được xuống cho đến khi người có thẩm quyền kiểm tra hào hôm nay. Sau khi mưa, phải kiểm tra lại.",
        zh: "今天负责检查的人看过之前，谁都不能下去。下过雨，要再检查一次。",
      },
    },
    {
      id: "out",
      source: "29 CFR 1926.651(c)(2) and (k)(2)",
      text: {
        en: "Stay close to the ladder. If you see a crack or falling dirt, get out first. Then tell your supervisor.",
        es: "Quédese cerca de la escalera. Si ve una grieta o tierra que cae, primero salga. Después avise a su supervisor.",
        pt: "Fique perto da escada. Se você vir uma rachadura ou terra caindo, primeiro saia. Depois avise o seu supervisor.",
        vi: "Hãy ở gần thang. Nếu thấy vết nứt hoặc đất rơi, hãy ra ngoài trước. Sau đó báo cho giám sát.",
        zh: "待在梯子附近。看到裂缝或者掉土，先出来，再告诉主管。",
      },
    },
  ],
  questions: [
    {
      id: "how-far",
      covers: "edge",
      text: {
        en: "Your turn. How far back from the edge do we keep the dirt?",
        es: "Ahora usted. ¿A qué distancia del borde dejamos la tierra?",
        pt: "Agora é com você. A que distância da borda a gente deixa a terra?",
        vi: "Đến lượt bạn. Chúng ta để đất cách mép hào bao xa?",
        zh: "轮到你了。土要离沟边多远？",
      },
      right: {
        en: "At least two feet from the edge.",
        es: "Por lo menos a dos pies del borde.",
        pt: "Pelo menos a dois pés da borda.",
        vi: "Cách mép hào ít nhất hai feet.",
        zh: "离沟边至少两英尺。",
      },
      wrong: {
        en: "Maybe one foot.",
        es: "Como un pie.",
        pt: "Acho que um pé.",
        vi: "Khoảng một feet.",
        zh: "大概一英尺。",
      },
      points: [
        {
          id: "two-feet",
          label: {
            en: "At least two feet",
            es: "Por lo menos dos pies",
            pt: "Pelo menos dois pés",
            vi: "Ít nhất hai feet",
            zh: "至少两英尺",
          },
          accept: {
            en: ["two feet", "two foot", "2 feet", "2 foot", "2 ft", "24 inches", "twenty four inches", "sixty centimeters", "60 centimeters", "60 cm"],
            es: ["dos pies", "2 pies", "sesenta centimetros", "60 centimetros", "60 cm", "24 pulgadas", "veinticuatro pulgadas"],
            pt: ["dois pes", "2 pes", "sessenta centimetros", "60 centimetros", "60 cm", "24 polegadas", "vinte e quatro polegadas"],
            vi: ["hai feet", "2 feet", "hai phít", "hai bộ", "sáu mươi xăng ti mét", "60 xăng ti mét", "sáu mươi xentimét", "60 xentimét", "sáu mươi centimét", "60 centimét", "sáu mươi phân", "60 phân", "60 cm"],
            zh: ["两英尺", "二英尺", "2英尺", "两尺", "2尺", "六十厘米", "60厘米", "六十公分", "60公分"],
          },
        },
      ],
    },
    {
      id: "see-crack",
      covers: "out",
      text: {
        en: "You're in the trench and you see a crack in the wall. What do you do?",
        es: "Usted está en la zanja y ve una grieta en la pared. ¿Qué hace?",
        pt: "Você está na vala e vê uma rachadura na parede. O que você faz?",
        vi: "Bạn đang ở dưới hào và thấy một vết nứt trên vách. Bạn làm gì?",
        zh: "你在沟里，看到沟壁上有裂缝。你怎么做？",
      },
      right: {
        en: "I get out right away, then I tell my supervisor.",
        es: "Primero salgo y después le aviso al supervisor.",
        pt: "Primeiro eu saio, depois aviso o supervisor.",
        vi: "Tôi ra ngoài trước, rồi báo cho giám sát.",
        zh: "我先出来，然后告诉主管。",
      },
      wrong: {
        en: "I tell my supervisor.",
        es: "Le aviso al supervisor.",
        pt: "Eu aviso o supervisor.",
        vi: "Tôi báo cho giám sát.",
        zh: "我告诉主管。",
      },
      points: [
        {
          id: "get-out",
          label: { en: "Get out first", es: "Salir primero", pt: "Sair primeiro", vi: "Ra ngoài trước", zh: "先出来" },
          accept: {
            en: ["get out", "getting out", "get everyone out", "get everybody out", "climb out", "climb up", "go out", "come out", "step out", "run out", "exit", "evacuat*", "out of the trench", "out of there", "leave the trench", "leave the area", "leave right away", "leave immediately", "leave first", "up the ladder"],
            es: ["salg*", "salir*", "salimos", "sali", "fuera", "afuera", "evacu*", "me subo", "subo por la escalera"],
            pt: ["saio", "sair*", "saimos", "saia", "saindo", "pra fora", "para fora", "fora da vala", "evacu*", "subo a escada", "subo pela escada"],
            vi: ["ra ngoài", "ra khỏi", "đi ra", "thoát ra", "thoát khỏi", "leo ra", "leo lên", "chạy ra", "lên trên", "rời khỏi", "ra trước"],
            zh: ["出来", "出去", "离开", "上来", "撤离", "撤出", "爬出", "爬上", "跑出", "先出"],
          },
        },
        {
          id: "tell",
          label: { en: "Tell the supervisor", es: "Avisar al supervisor", pt: "Avisar o supervisor", vi: "Báo cho giám sát", zh: "告诉主管" },
          accept: TELL,
        },
      ],
    },
  ],
};

export const LADDER: Sample = {
  id: "ladder",
  title: {
    en: "The ladder to level two",
    es: "La escalera al segundo nivel",
    pt: "A escada para o segundo nível",
    vi: "Thang lên tầng hai",
    zh: "通往二层的梯子",
  },
  place: "North stairwell, level 1 to 2",
  spoken:
    "Alright, the ladder up to level two. Make sure it's on flat, solid ground and sticks up three feet past the landing. " +
    "Face it when you climb and keep a hand on it. If a rung's broken, don't use it, tag it and let me know.",
  hazards: ["Ladder too short at the top", "Damaged rungs", "Uneven ground"],
  lines: [
    {
      id: "hello",
      text: {
        en: "Hi, I'm Yuzu. One minute on the ladder to level two.",
        es: "Hola, soy Yuzu. Un minuto sobre la escalera al segundo nivel.",
        pt: "Oi, eu sou o Yuzu. Um minuto sobre a escada para o segundo nível.",
        vi: "Chào bạn, mình là Yuzu. Một phút về cái thang lên tầng hai.",
        zh: "大家好，我是柚子。用一分钟讲讲上二层的梯子。",
      },
    },
    {
      id: "set",
      source: "29 CFR 1926.1053(b)(1) and (b)(6)",
      text: {
        en: "Set it on firm, level ground. The side rails go at least three feet above the landing, so you have something to hold.",
        es: "Póngala en suelo firme y nivelado. Los rieles deben sobresalir por lo menos tres pies por encima del nivel de arriba, para tener de dónde agarrarse.",
        pt: "Apoie a escada em chão firme e nivelado. Os montantes devem passar pelo menos três pés do piso de cima, uns noventa centímetros, para você ter onde segurar.",
        vi: "Đặt thang trên nền chắc và bằng phẳng. Hai thanh dọc phải cao hơn sàn trên ít nhất ba feet, khoảng chín mươi xăng-ti-mét, để bạn có chỗ bám.",
        zh: "把梯子放在结实、平整的地面上。两边的梯梁要高出上层平台至少三英尺，大约九十厘米，这样你才有地方抓。",
      },
    },
    {
      id: "climb",
      source: "29 CFR 1926.1053(b)(20) and (b)(21)",
      text: {
        en: "Face the ladder going up and coming down, and always keep a hand on it.",
        es: "Suba y baje de frente a la escalera, y siempre con una mano agarrada.",
        pt: "Suba e desça de frente para a escada, sempre com uma mão segurando.",
        vi: "Khi lên và khi xuống đều quay mặt vào thang, và luôn có một tay nắm thang.",
        zh: "上下梯子都要面对梯子，手要一直抓住。",
      },
    },
    {
      id: "broken",
      source: "29 CFR 1926.1053(b)(16)",
      text: {
        en: "A bent rail or a broken rung? Don't climb it. Tag it \"do not use\" and tell your supervisor.",
        es: "¿Un riel doblado o un peldaño roto? No la use. Póngale una etiqueta de «no usar» y avise a su supervisor.",
        pt: "Um montante torto ou um degrau quebrado? Não use. Coloque uma etiqueta de «não usar» e avise o seu supervisor.",
        vi: "Thanh dọc bị cong hoặc bậc thang bị gãy? Đừng dùng thang đó. Gắn thẻ «không sử dụng» và báo cho giám sát.",
        zh: "梯梁弯了，或者横档断了？不要用。挂上“禁止使用”的牌子，然后告诉主管。",
      },
    },
  ],
  questions: [
    {
      id: "how-high",
      covers: "set",
      text: {
        en: "Your turn. How far do the rails go above the landing?",
        es: "Ahora usted. ¿Cuánto deben sobresalir los rieles por encima del nivel de arriba?",
        pt: "Agora é com você. Quanto os montantes devem passar do piso de cima?",
        vi: "Đến lượt bạn. Hai thanh dọc phải cao hơn sàn trên bao nhiêu?",
        zh: "轮到你了。梯梁要高出上层平台多少？",
      },
      right: {
        en: "Three feet above the landing.",
        es: "Tres pies por encima del nivel de arriba.",
        pt: "Três pés acima do piso de cima.",
        vi: "Cao hơn sàn trên ba feet.",
        zh: "高出平台三英尺。",
      },
      wrong: {
        en: "Just even with the landing.",
        es: "Al mismo nivel que el piso.",
        pt: "No mesmo nível do piso.",
        vi: "Bằng với sàn trên.",
        zh: "跟平台一样高。",
      },
      points: [
        {
          id: "three-feet",
          label: { en: "At least three feet", es: "Por lo menos tres pies", pt: "Pelo menos três pés", vi: "Ít nhất ba feet", zh: "至少三英尺" },
          accept: {
            en: ["three feet", "three foot", "3 feet", "3 foot", "3 ft", "36 inches", "thirty six inches", "a yard", "one yard", "ninety centimeters", "90 centimeters", "90 cm", "one meter", "1 meter", "a meter"],
            es: ["tres pies", "3 pies", "noventa centimetros", "90 centimetros", "90 cm", "36 pulgadas", "treinta y seis pulgadas", "un metro", "1 metro"],
            pt: ["tres pes", "3 pes", "noventa centimetros", "90 centimetros", "90 cm", "um metro", "1 metro"],
            vi: ["ba feet", "3 feet", "ba phít", "ba bộ", "chín mươi xăng ti mét", "90 xăng ti mét", "chín mươi xentimét", "90 xentimét", "chín mươi centimét", "90 centimét", "chín mươi phân", "90 phân", "90 cm", "một mét", "1 mét"],
            zh: ["三英尺", "3英尺", "三尺", "3尺", "九十厘米", "90厘米", "九十公分", "90公分", "一米", "1米"],
          },
        },
      ],
    },
    {
      id: "broken-rung",
      covers: "broken",
      text: {
        en: "You find a broken rung. What do you do?",
        es: "Encuentra un peldaño roto. ¿Qué hace?",
        pt: "Você encontra um degrau quebrado. O que você faz?",
        vi: "Bạn thấy một bậc thang bị gãy. Bạn làm gì?",
        zh: "你发现一根横档断了。你怎么做？",
      },
      right: {
        en: "I don't use it. I tag it and tell my supervisor.",
        es: "No la uso, le pongo la etiqueta y aviso al supervisor.",
        pt: "Não uso. Coloco a etiqueta e aviso o supervisor.",
        vi: "Tôi không dùng, gắn thẻ rồi báo cho giám sát.",
        zh: "不用它，挂上牌子，告诉主管。",
      },
      wrong: {
        en: "I skip that rung and tell my supervisor.",
        es: "Me salto ese peldaño y le aviso al supervisor.",
        pt: "Pulo esse degrau e aviso o supervisor.",
        vi: "Tôi bước qua bậc đó rồi báo cho giám sát.",
        zh: "跨过那一根，告诉主管。",
      },
      points: [
        {
          id: "dont-use",
          label: { en: "Don't use it", es: "No usarla", pt: "Não usar", vi: "Không dùng", zh: "不要用" },
          accept: {
            en: ["dont use", "do not use", "not use", "not using", "wont use", "wouldnt use", "cant use", "never use", "dont climb", "do not climb", "not climb", "not climbing", "wont climb", "wouldnt climb", "never climb", "dont go up", "stop using", "stay off", "out of service", "another ladder", "different ladder", "new ladder", "nobody uses", "no one uses"],
            es: ["no la uso", "no lo uso", "no uso", "no usar*", "no la use", "no la usen", "no se usa", "no se puede usar", "no se debe usar", "no la voy a usar", "no voy a usar*", "no hay que usar*", "no debo usar*", "no la utilizo", "no utiliz*", "no me subo", "no subo", "no subir*", "otra escalera", "fuera de servicio"],
            pt: ["nao uso", "nao usar*", "nao use", "nao se usa", "nao se pode usar", "nao pode usar", "nao posso usar", "nao vou usar", "nao da para usar", "nao utiliz*", "nao subo", "nao subir*", "nao vou subir", "outra escada", "fora de servico"],
            vi: ["không dùng", "không sử dụng", "không được dùng", "không được sử dụng", "không leo", "không trèo", "không được leo", "đừng dùng", "đừng sử dụng", "đừng leo", "ngừng sử dụng", "ngưng sử dụng", "thang khác"],
            zh: ["不用", "不要用", "不能用", "不再用", "不使用", "不要使用", "不能使用", "停止使用", "不爬", "不要爬", "不能爬", "不上", "别用", "别爬", "换一个", "换一把", "换梯子"],
          },
        },
        {
          id: "tag-tell",
          label: { en: "Tag it or tell the supervisor", es: "Etiquetarla o avisar al supervisor", pt: "Etiquetar ou avisar o supervisor", vi: "Gắn thẻ hoặc báo giám sát", zh: "挂牌或告诉主管" },
          accept: {
            en: [...TELL.en, "tag*", "label*", "mark it"],
            es: [...TELL.es, "etiquet*", "marco", "marcar*", "marcarla"],
            pt: [...TELL.pt, "etiquet*", "marco", "marcar"],
            vi: [...TELL.vi, "gắn thẻ", "treo thẻ", "treo biển", "gắn biển", "đánh dấu"],
            zh: [...TELL.zh, "挂牌", "挂上", "贴标", "标记", "牌子"],
          },
        },
      ],
    },
  ],
};

export const SAMPLES: Record<string, Sample> = { trench: TRENCH, ladder: LADDER };
export const SAMPLE_IDS = ["trench", "ladder"] as const;
export type SampleId = (typeof SAMPLE_IDS)[number];

/** Yuzu's short replies after an answer. */
export const REPLIES: Record<"good" | "again" | "done" | "person", PerLang<string>> = {
  good: {
    en: "That's it. Nice work.",
    es: "Eso es. Buen trabajo.",
    pt: "Isso mesmo. Bom trabalho.",
    vi: "Đúng rồi. Làm tốt lắm.",
    zh: "对了，做得好。",
  },
  again: {
    en: "You missed something. Watch this part again.",
    es: "Le faltó algo. Vea esta parte otra vez.",
    pt: "Faltou uma coisa. Veja esta parte de novo.",
    vi: "Bạn còn thiếu một ý. Xem lại phần này nhé.",
    zh: "还漏了一点。再看一遍这一段。",
  },
  done: {
    en: "You're signed off. Stay safe out there.",
    es: "Listo, ya quedó registrado. Cuídese mucho.",
    pt: "Pronto, está registrado. Cuide-se.",
    vi: "Xong rồi, bạn đã được xác nhận. Giữ an toàn nhé.",
    zh: "好了，已经登记。注意安全。",
  },
  person: {
    en: "Let's have your supervisor go over this with you in person.",
    es: "Mejor que su supervisor se lo explique en persona.",
    pt: "É melhor o seu supervisor explicar isso pessoalmente.",
    vi: "Để giám sát giải thích trực tiếp cho bạn nhé.",
    zh: "请主管当面再给你讲一遍。",
  },
};
