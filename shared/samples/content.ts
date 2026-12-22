import type { SampleLang } from "../languages";

type PerLang<T> = Record<SampleLang, T>;

export type SamplePoint = { id: string; label: PerLang<string>; accept: PerLang<string[]>; limit?: "min" | "max" };
export type SampleQuestion = {
  id: string;
  covers: string;
  text: PerLang<string>;
  points: SamplePoint[];
  inOrder?: boolean;
  refuse?: PerLang<string[]>;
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

/**
 * Ways to say "I tell the person in charge", shared by both talks. Naming the supervisor isn't
 * enough ("I get out and wait for my supervisor"), so most phrases need a word for telling as well.
 */
const TELL: PerLang<string[]> = {
  en: [
    "tell|tells|telling|told|call|calls|calling|called|notify|notifies|inform|informs|alert|alerts|warn|warns|radio|contact|text|ask|find|let|lets|show|go to|go get|go find|get my|get the|talk to|talk with|speak to|speak with|yell for|yell to|shout for|holler for|run to|say it to + supervisor|supervisors|foreman|foremen|boss|bosses|manager|superintendent|super|lead|leader|competent person|safety officer|safety manager|person in charge",
    "report*", "notify", "call it in",
    "tell someone|tell somebody|tell everyone|tell everybody|tell them|tell him|tell her|tell you",
    "let someone know|let somebody know|let everyone know|let them know|let him know|let her know|let you know",
    "warn everyone|warn everybody|warn the others|warn the crew|come find you|come get you|sound the alarm|raise the alarm",
  ],
  es: [
    "digo|decir*|dile|dígale|cuento|contar*|hablo|hablar*|llamo|llamar*|llame|llámele|busco|buscar*|aviso|avisar*|avise|avisa|avísele|pregunto|preguntar*|enseño|enseñar*|muestro|mostrar*|grito|gritar*|marco|marcar*|voy|ir|corro + al|a mi|a su|a la|a el|con el|con mi|con la|con su + supervisor*|jefe|jefa|capataz|encargado|encargada|mayordomo|patrón|patrona|persona competente|responsable|sobrestante|maestro de obra|ingeniero|líder|foreman|boss|manager",
    "digo|aviso|llamo|busco|avisamos + supervisor*|jefe|jefa|capataz|encargado|encargada|mayordomo|patrón|foreman|boss",
    "aviso|avisa|avisar*|avisamos|avisando|report*|informo|informa|informar*|notifico|notifica|notificar*|comunico|comunica|comunicar*",
    "le digo|les digo|se lo digo|le cuento|le hablo|le llamo|lo llamo|la llamo|le marco|decirle|decirles|dar parte|doy parte",
  ],
  pt: [
    "digo|dizer*|conto|contar*|falo|falar*|fale|fala|chamo|chamar*|chame|chama|procuro|procurar*|ligo|ligar*|aviso|avisar*|avise|avisa|mostro|mostrar*|pergunto|perguntar*|grito|gritar*|vou até|vou no|corro até + supervisor*|chefe|chefia|encarregado|encarregada|mestre|pessoa competente|gerente|líder|responsável|patrão|engenheiro|técnico|foreman|boss|manager",
    "aviso|avisa|avisar*|avisamos|avisando|report*|relat*|informo|informa|informar*|notifico|notifica|notificar*|comunico|comunica|comunicar*",
    "falo pra ele|falo com ele|digo pra ele|falo para ele|fala com ele|chama ele",
  ],
  vi: [
    "báo|báo cáo|báo tin|thông báo|gọi|kêu|nói|nói với|nói cho|nói lại|tìm|kiếm|gặp|hỏi|cho + giám sát|sếp|quản lý|đốc công|người có thẩm quyền|người phụ trách|chủ|cai|thầu|trưởng nhóm|tổ trưởng|đội trưởng|chỉ huy|kỹ sư|foreman|supervisor|boss|manager",
    "báo ngay|báo liền|báo lại|báo cáo|đi báo|rồi báo|và báo|sau đó báo|tôi báo|em báo|mình báo|phải báo|báo cho mọi người",
  ],
  zh: [
    "告诉|通知|报告|汇报|跟|找|叫|喊|向|给|和|让|联系|请 + 主管|工头|老板|领班|班长|组长|负责人|负责的人|管事的|带班的|头儿|经理|上级|领导|安全员|工长|监工|师傅",
    "上报|报告|汇报|告诉他|通知他|跟他说|告诉上面|告诉大家|通知大家",
  ],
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
      refuse: {
        en: ["feet deep|foot deep|my feet|my two feet", "right at the edge|right on the edge|right next to the edge"],
        es: ["de fondo|de hondo|de profundidad|mis dos pies|mis pies", "en la mera orilla|en el mero borde|junto al borde"],
        pt: ["de fundo|de profundidade|meus pés|meus dois pés", "bem na beira"],
        vi: ["feet sâu|sâu hai|sâu 2|bàn chân", "sát mép|ngay mép"],
        zh: ["英尺深|深两|深2", "边上就行|随便放"],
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
          limit: "min",
          accept: {
            en: ["2 feet", "2 foot", "2 ft", "24 inches", "60 centimeters", "60 cm", "61 centimeters", "61 cm"],
            es: ["2 pies", "24 pulgadas", "60 centímetros", "60 cm", "61 centímetros"],
            pt: ["2 pés", "24 polegadas", "60 centímetros", "60 cm", "61 centímetros"],
            vi: ["2 feet", "2 foot", "2 phít", "2 bộ", "24 inch", "60 xăng ti mét", "60 xăng ti", "60 xentimét", "60 centimét", "60 centimet", "60 phân", "60 cm", "6 tấc"],
            zh: ["2英尺", "2尺", "24英寸", "60厘米", "60公分"],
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
        en: "I tell my supervisor, then I get out.",
        es: "Le aviso al supervisor.",
        pt: "Eu aviso o supervisor.",
        vi: "Tôi báo cho giám sát.",
        zh: "我告诉主管。",
      },
      inOrder: true,
      refuse: {
        en: [
          "keep working|keep digging|keep going|keep on working|keep on digging|continue working|continue digging|finish*",
          "stay in|stay there|stay put|stay inside|stay down|wait inside|wait in the|wait and see",
          "if|when + bigger|worse|is big|is bad|is serious|is deep|gets bad|looks bad|looks serious",
          "grab|get|take|pick up|bring|save|collect + tools|gear|stuff|equipment", "get out my phone|get out my cell|get out the phone|get out the tape|get out the shovel",
          "i fill|i patch|i cover|i fix|fix it myself",
          "if|when|once|until|unless + he|she|they|boss|supervisor|foreman|manager|someone|somebody + says|say|tells|tell|asks|ask|orders|yells",
        ],
        es: [
          "sigo|le sigo|seguir trabajando|seguir cavando|seguirle|termino|terminar*|acabo de cavar|acabo mi|acabo el|acabo la|acabo lo|acabo y",
          "me quedo ahí|me quedo adentro|me quedo dentro|me quedo en la zanja|me quedo quieto|me quedo trabajando|espero adentro|espero a ver",
          "si|cuando + más grande|es grande|está grande|fuera grande|peor|crece|creciera|empeora|se ve mal|se ve feo|se ve fea|se pone feo",
          "agarro|recojo|saco|junto|guardo|levanto|traigo|busco + herramienta*|fierros|mis cosas|mis tiliches|equipo|material",
          "la tapo|la relleno|la arreglo|le echo tierra",
          "den el aviso|dan el aviso", "si|cuando|hasta que + dice|dicen|diga|digan|avisan|avisen|manda|mandan|manden|ordena|ordenan|ordenen",
        ],
        pt: [
          "continuo|continuar*|sigo trabalhando|sigo cavando|sigo com|termino|terminar*|acabo de cavar|acabo o|acabo a|acabo meu",
          "fico lá|fico aí|fico ali|fico dentro|fico na vala|fico parado|fico trabalhando|espero dentro",
          "se|quando + maior|for grande|estiver grande|está grande|é grande|pior|piorar|aumentar|crescer|ficar feio",
          "pego|recolho|tiro|junto|guardo|busco|levo + ferramenta*|minhas coisas|equipamento|material", "tapo a|tapo ela|conserto a|arrumo a",
          "quando|se|até + mandar|mandarem|disser|disserem|avisarem|falarem|pedirem|liberar|liberarem|autorizar|autorizarem",
          "quando|se|até + supervisor*|chefe|encarregado|mestre + avisar|falar|pedir",
        ],
        vi: [
          "làm tiếp|tiếp tục làm|tiếp tục đào|tiếp tục công việc|đào tiếp|làm cho xong|làm xong|đào xong|xong việc", "ở lại|đứng yên|ở yên|ở dưới đó|ngồi yên|chờ xem",
          "nếu|khi|khi nào + lớn hơn|lớn quá|to hơn|to quá|nặng hơn|nghiêm trọng|lan rộng", "nếu lớn|nếu to|nếu nặng", "lấy|gom|dọn|cất|mang + đồ|đồ nghề|dụng cụ|máy", "tự trám|tự lấp",
          "nếu|khi|khi nào|chờ|đợi + sếp|giám sát|quản lý|đốc công|người ta|họ|ai + bảo|kêu|nói|yêu cầu|cho phép",
        ],
        zh: [
          "继续|接着干|接着挖|干完|做完|挖完|弄完", "待在里面|待在那|待在沟|留在里面|留在沟|站着不动|再看看",
          "如果|要是|等 + 大了|变大|更大|很大|太大|严重|厉害", "把|拿|收|收拾 + 工具|东西|设备|材料", "自己填|自己补|自己堵", "裂缝出来了",
          "如果|要是|等 + 主管|工头|老板|领班|领导|他|他们|有人|上面 + 说|叫|让|通知|喊",
        ],
      },
      points: [
        {
          id: "get-out",
          label: { en: "Get out first", es: "Salir primero", pt: "Sair primeiro", vi: "Ra ngoài trước", zh: "先出来" },
          accept: {
            en: [
              "get out|gets out|getting out|got out|climb out|climbing out|crawl out|jump out|hop out|step out|come out|go out|going out|run out|running out|back out|head out|walk out|move out|clear out|bail out",
              "get the heck out|get the hell out|get my butt out|get my ass out|get outta|out of that|out of this",
              "get everyone out|get everybody out|get the crew out|get my crew out|get myself out|get us out|get people out",
              "exit", "evacuat*", "run away", "get away from", "i'm out|i am out|we're out|we are out|everyone's out|everybody's out|everyone is out|everybody is out",
              "out of the trench|out of the hole|out of the ditch|out of there",
              "leave the trench|leave the hole|leave the ditch|leave the area|leave that trench|leave right away|leave immediately|leave first|leave now|leave quickly",
              "leaving the trench|leaving the hole|leaving the ditch|leaving the area|leaving right away|leaving immediately|leaving first|leaving now",
              "up the ladder", "climb up", "climb the ladder",
            ],
            es: [
              "salgo|sale|salga|salgan|salgamos|salimos|salí|saliendo|salir*|saldr*|salte|sálgase|sal de ahí|sal de la zanja", "fuera|afuera",
              "evacu*", "me subo|subo la escalera|subo por la escalera|trepo la escalera|para arriba|pa arriba",
              "abandono la zanja|dejo la zanja|me retiro|me quito de ahí|me voy de ahí|me pelo|me largo",
            ],
            pt: [
              "saio|sai|saímos|saia|saiam|saindo|sair*", "pra fora|para fora|fora da vala|caio fora|cai fora",
              "evacu*", "subo a escada|subo pela escada|subir a escada|subir pela escada", "abandono a vala|deixo a vala|me retiro",
            ],
            vi: [
              "ra ngoài|ra khỏi|đi ra|chạy ra|leo ra|bò ra|trèo ra|nhảy ra|thoát ra|thoát khỏi|rời khỏi|ra trước|ra liền|ra ngay",
              "leo lên|trèo lên|đi lên|chạy lên|lên khỏi|lên liền|lên ngay|lên mặt đất|leo thang",
            ],
            zh: [
              "出来|出去|上来|上去|爬出|跑出|撤出|逃出|撤离|先撤|马上撤|赶紧撤|出沟|出坑",
              "离开沟|离开坑|离开那里|离开现场|先离开|马上离开|立刻离开|立即离开|赶紧离开|赶快离开", "爬梯子",
            ],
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
      refuse: {
        en: ["below|under|short of + landing|floor|platform|top", "from the wall|off the wall|away from the wall|from the base"],
        es: ["debajo del|por debajo|abajo del|más abajo|antes del", "de la pared|del muro|de la base"],
        pt: ["abaixo do|abaixo da|embaixo do|por baixo|mais baixo|antes do", "da parede|do muro|da base"],
        vi: ["dưới sàn|thấp hơn|bên dưới|phía dưới", "cách tường|từ tường|chân thang"],
        zh: ["低于|下面|以下|平台低|比平台矮", "离墙|距墙|距离墙|梯子脚|梯脚"],
      },
      points: [
        {
          id: "three-feet",
          label: { en: "At least three feet", es: "Por lo menos tres pies", pt: "Pelo menos três pés", vi: "Ít nhất ba feet", zh: "至少三英尺" },
          limit: "min",
          accept: {
            en: ["3 feet", "3 foot", "3 ft", "36 inches", "a yard", "90 centimeters", "90 cm", "91 centimeters", "91 cm", "1 meter"],
            es: ["3 pies", "36 pulgadas", "90 centímetros", "90 cm", "91 centímetros", "1 metro", "1 yarda"],
            pt: ["3 pés", "36 polegadas", "90 centímetros", "90 cm", "91 centímetros", "1 metro", "1 jarda"],
            vi: ["3 feet", "3 foot", "3 phít", "3 bộ", "36 inch", "90 xăng ti mét", "90 xăng ti", "90 xentimét", "90 centimét", "90 centimet", "90 phân", "90 cm", "9 tấc", "1 mét", "1 thước"],
            zh: ["3英尺", "3尺", "36英寸", "90厘米", "90公分", "1米"],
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
      refuse: {
        en: [
          "skip that|skip the|skip it|skip over|step over|jump over|avoid that rung|avoid the rung|avoid the broken|around it",
          "carefully|careful + use|climb|go up", "use it careful*|climb careful*|climb it careful*|go careful*|use it anyway|use it slow*|climb slow*|keep using|keep climbing|hold on tight",
          "use it for now|use it until|use it one|one more time|just this once|in the meantime|use this one|use that one",
          "the one above|the one below|the next rung|next one up|the other rungs|another rung",
          "tape it|tie it|fix it myself|i fix it|i'll fix it|repair it myself",
        ],
        es: [
          "me salto|saltarme|saltar ese|brinco|brincar*|paso por encima|evito ese|evitar ese|piso los otros|piso el otro", "piso|uso|agarro|paso al + el de arriba|el de abajo|el siguiente|el que sigue|de arriba|siguiente",
          "uso|subo|usarla|subir|voy + con cuidado|despacio|despacito", "sigo usando|sigo usándola|la sigo usando|sigo subiendo",
          "uso esa|uso ésa|uso esta|uso ésta|la uso así|la uso igual|la uso mientras|la uso hasta|la uso por|la uso nomás|la uso de todos modos",
          "la amarro|la arreglo|arreglarla yo|le pongo cinta|le pongo tape",
        ],
        pt: [
          "pulo|pular|passo por cima|evito esse|evitar esse|piso nos outros|piso no outro", "piso|uso|vou|passo + o de cima|no de cima|no de baixo|no próximo|pro próximo",
          "uso|subo|usar|subir|vou + com cuidado|devagar", "continuo usando|continuo subindo|continuar usando",
          "uso essa|uso esta|uso ela mesmo|uso assim mesmo|uso mesmo assim|uso até|uso enquanto|uso só",
          "passo fita|amarro|conserto ela|eu conserto|eu mesmo conserto",
        ],
        vi: ["bước qua|nhảy qua|bỏ qua bậc|né bậc|tránh bậc", "dùng|leo|trèo|xài + cẩn thận|từ từ|nhẹ nhàng", "cẩn thận + leo|trèo|dùng", "cứ dùng|vẫn dùng|vẫn leo|cứ leo|dùng tiếp|leo tiếp|tự sửa|cột lại|dán băng keo", "dùng tạm|xài tạm|leo tạm|dùng đỡ|xài đỡ|leo đỡ", "bậc trên|bậc dưới|bậc kế|bậc khác|bậc tiếp theo"],
        zh: ["跨过|跳过|绕过|避开那", "小心 + 爬|用|上", "慢慢爬|慢慢上|继续用|继续爬|照样用|照样爬|接着用|先用着|先爬着|凑合|将就|暂时用", "踩上面|踩下面|踩别的|踩旁边|上一根|下一根|别的横档", "自己修|绑一下|用胶带|不用担心|不用怕|没关系|没事"],
      },
      points: [
        {
          id: "dont-use",
          label: { en: "Don't use it", es: "No usarla", pt: "Não usar", vi: "Không dùng", zh: "不要用" },
          accept: {
            en: [
              "don't|do not|not|won't|never|can't|cannot|wouldn't|shouldn't|nobody|no one|stop + use|uses|using|climb|climbs|climbing|go up|go on|get on|step on|stand on|touch",
              "stay off|out of service|out of use|another ladder|different ladder|new ladder|good ladder|other ladder",
              "grab|get|use|take|find|pick|bring|switch to + another one|a different one|a new one|a good one|the other one",
              "take it down|throw it away|get rid of it|trash it|lock it out",
            ],
            es: [
              "no|nunca|nadie|ni|tampoco|jamás|sin|dejo de|dejar de|dejen de|paro de + uso|use|usen|usa|usan|usamos|usar*|utiliz*|ocup*|agarr*|subo|suba|suban|sube|subimos|subir*|trepo|trepar*|toco|toquen|pisar*|piso",
              "otra escalera|escalera nueva|escalera buena|fuera de servicio|de servicio|fuera de uso",
              "agarro|busco|uso|traigo|consigo|pido|tomo|cambio por + otra", "la quito|la retiro|la tiro|la cambio|a la basura",
            ],
            pt: [
              "não|nunca|ninguém|nem|jamais|paro de|parar de|deixo de + uso|use|usem|usa|usam|usamos|usar*|utiliz*|subo|suba|subam|sobe|subimos|subir*|mexo|piso|pisar*",
              "outra escada|escada nova|escada boa|fora de serviço|fora de uso|de uso|isolo|isola|interdit*",
              "pego|busco|uso|trago|peço|troco por + outra", "troco a escada|troco ela|retiro ela|jogo fora",
            ],
            vi: ["không|đừng|chưa|ngừng|ngưng|cấm|thôi + dùng|sử dụng|xài|leo|trèo|bước lên|đi lên|đụng", "thang khác|cái khác|đổi thang|thay thang|thang mới", "vứt|bỏ đi|bỏ thang|cất đi|để riêng"],
            zh: [
              "不能|不要|不可以|不再|不会|不敢|别|停止|禁止|不得|不许|不准 + 用|使用|爬|踩|上去|碰", "不用它|不用这|不用那|不用梯子|不用坏|不用了|不爬|不使用|不上|别上|别爬|别用|停用",
              "换一个|换一把|换梯子|换个|换把|换掉|另一个|另一把|扔掉|撤走|收走|报废",
            ],
          },
        },
        {
          id: "tag-tell",
          label: { en: "Tag it or tell the supervisor", es: "Etiquetarla o avisar al supervisor", pt: "Etiquetar ou avisar o supervisor", vi: "Gắn thẻ hoặc báo giám sát", zh: "挂牌或告诉主管" },
          accept: {
            en: [...TELL.en, "tag*", "label*", "mark it|mark the ladder|marking it|put a sign|put a tag"],
            es: [...TELL.es, "etiquet*", "la marco|marcarla|marco la escalera|marcar la escalera|pongo un letrero|pongo una señal"],
            pt: [...TELL.pt, "etiquet*", "marco a escada|marcar a escada|marco ela|coloco uma placa|coloco um aviso|sinalizo"],
            vi: [...TELL.vi, "gắn thẻ|treo thẻ|treo biển|gắn biển|đánh dấu|dán thẻ|dán giấy|gắn bảng|treo bảng"],
            zh: [...TELL.zh, "挂牌|挂上|挂个|贴标|贴上|标记|牌子|标签|做个记号"],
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
