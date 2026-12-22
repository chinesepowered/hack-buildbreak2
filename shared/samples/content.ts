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
    "tell|tells|telling|told|call|calls|calling|called|notify|notifies|inform|informs|alert|alerts|warn|warns|radio|contact|text|ask|find|let|lets|show|go to|go get|go find|get my|get the|talk to|talk with|speak to|speak with|yell for|yell to|yell at|shout for|shout to|shout at|holler for|holler to|holler at|yelling for|yelling to|yelling at|shouting for|shouting to|shouting at|hollering for|hollering to|hollering at|getting my|getting the|going to get|going to find|gonna get|gonna find|finding|asking|letting|alerting|informing|notifying|talking to|speaking to|run to|run tell|say it to|flag|flag down|grab|give|hit up|get hold of|get a hold of|get ahold of|track down|fetch|bring|go see|ring|phone|show it to|point it out to|told|informed + supervisor|supervisors|foreman|foremen|forman|boss|bosses|bossman|manager|superintendent|super|supe|lead|leader|leadman|lead man|leadhand|lead hand|gaffer|pusher|chief|crew chief|competent person|safety officer|safety manager|safety guy|safety man|safety lady|safety person|person in charge|guy in charge|in charge|pm|gc",
    "boss|boss's|supervisor|supervisor's|super|super's|foreman|foreman's|forman|gaffer|lead|manager|superintendent + hears about|hear about|hearing about|gets told|gets a call|is gonna know|is going to know|needs to know|has to know|gotta know",
    "report*", "notify", "notifying", "call it in",
    "give him|give her|give them|give the boss|give my boss + shout|holler|call|ring|heads up|yell", "call him|call her|call them|radio it|radio up|radio it in|on the radio|call it in|phone it in", "tell someone|tell somebody|tell everyone|tell everybody|tell them|tell him|tell her|tell you",
    "let someone know|let somebody know|let everyone know|let them know|let him know|let her know|let you know",
    "warn everyone|warn everybody|warn the others|warn the crew|come find you|come get you|sound the alarm|raise the alarm",
  ],
  es: [
    "digo|decir*|dile|dígale|cuento|contar*|hablo|hablar*|llamo|llamar*|llame|llámele|busco|buscar*|aviso|avisar*|avise|avisa|avísele|pregunto|preguntar*|enseño|enseñar*|muestro|mostrar*|grito|gritar*|marco|marcar*|voy|ir|corro|platico|platicar*|comento|comentar*|decís|avisás|llamás|contás|traigo|jalo|grita|chiflo|silbo|cuéntale|dije|avisé|llevo|informo + al|a mi|a su|a la|a el|con el|con mi|con la|con su + supervisor*|jefe|jefa|capataz|encargado|encargada|mayordomo|patrón|patrona|persona competente|responsable|sobrestante|maestro|maestro de obra|jefe de obra|ingeniero|ingeniera|inge|residente|cabo|líder|super|contratista|dueño|foreman|forman|bos|boss|manager|lead|safety|seguridad",
    "digo|aviso|llamo|busco|avisamos + supervisor*|jefe|jefa|capataz|encargado|encargada|mayordomo|patrón|foreman|boss",
    "aviso|avisa|avisar*|avisamos|avisando|avisás|avisale|avisá|avise|avisen|avisé|report*|informo|informa|informar*|notifico|notifica|notificar*|comunico|comunica|comunicar*",
    "doy aviso|dar aviso|doy el aviso|dar el aviso|paso el reporte|paso el aviso|paso la voz|pongo al tanto|le echo un grito|le pego un grito|le doy un grito|le decís|le contás|contale|decile|le comento|le platico",
    "le digo|les digo|se lo digo|le cuento|le hablo|le llamo|lo llamo|la llamo|le marco|decirle|decirles|dar parte|doy parte",
  ],
  pt: [
    "digo|dizer*|conto|contar*|falo|falar*|fale|fala|chamo|chamar*|chame|chama|procuro|procurar*|ligo|ligar*|aviso|avisar*|avise|avisa|mostro|mostrar*|pergunto|perguntar*|grito|gritar*|vou até|vou no|vou atrás|vou procurar|corro até|corro atrás|passo pro|passo para o|dou um toque no|dou um grito pro|explico|explicar*|comento|comentar*|trago o|trago a|busco o|busco a|avisei|falei|chamei|contei|disse|mando mensagem + supervisor*|chefe|chefia|encarregado|encarregada|mestre|pessoa competente|gerente|líder|responsável|patrão|patroa|dono|engenheiro|engenheira|técnico|técnica|mestre de obra|mestre de obras|feitor|capataz|cabo|segurança|foreman|boss|manager",
    "aviso|avisa|avisar*|avisamos|avisando|report*|relat*|informo|informa|informar*|notifico|notifica|notificar*|comunico|comunica|comunicar*",
    "dou um toque|dou um grito|passo o aviso|passo a informação|passo o rádio|falo pra ele|falo com ele|digo pra ele|falo para ele|fala com ele|chama ele",
  ],
  vi: [
    "báo|báo cáo|báo tin|thông báo|gọi|kêu|nói|nói với|nói cho|nói lại|tìm|kiếm|gặp|hỏi|cho|alo|a lô|điện|nhắn|la|hú|trình|méc|chạy lại|chạy đi + giám sát|sếp|xếp|quản lý|đốc công|người có thẩm quyền|người phụ trách|người chịu trách nhiệm|chủ|cai|thầu|trưởng nhóm|nhóm trưởng|tổ trưởng|đội trưởng|trưởng|chỉ huy|kỹ sư|cán bộ an toàn|người an toàn|bên an toàn|foreman|supervisor|super|boss|manager|lead",
    "báo ngay|báo liền|báo lại|báo cáo|đi báo|rồi báo|và báo|sau đó báo|tôi báo|em báo|mình báo|phải báo|báo cho mọi người",
  ],
  zh: [
    "告诉|通知|报告|汇报|跟|找|叫|喊|向|给|和|让|联系|请|知会|讲给|说给|报给|打给|同 + 主管|工头|老板|领班|班长|组长|队长|负责人|负责的|管事的|管事儿的|带班的|带工的|带队的|头儿|经理|上级|上头|上面的人|领导|安全员|管安全的|工长|管工|监工|监理|师傅|老大|主任|包工头|foreman|supervisor|super|boss|manager",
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
            vi: ["2 feet", "2 foot", "2 phít", "2 bộ", "24 inch", "24 in", "60 xăng ti mét", "60 xăng ti", "60 xentimét", "60 centimét", "60 centimet", "60 phân", "60 cm", "6 tấc"],
            zh: ["2英尺", "2呎", "2尺", "24英寸", "60厘米", "60公分"],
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
              "^out", "outta there|outta here|outta that|outta the|out of here|out the trench|out the hole|out the ditch",
              "climb right out|climb back out|climb up out|climb on out|come right out|get right out|get straight out|get back out|get on out|get up out|run right out|jump right out|scramble out|scramble up|hustle out|haul ass out|haul ass up|haul my ass out|haul my ass up|haul butt out|haul butt up|book it out|i bail|i'd bail|we bail|skedaddle|run for it",
              "get my tail out|get my behind out|get my rear out|get my guys out|get the guys out|get the boys out|get them out|get all of us out|vacate|vacated",
              "get clear|got clear|clear the trench|clear the hole|clear the area|i'm up top|i am up top|we're up top|get up top|got up top|back up top|once up top|i'm topside|get topside|out and up", "from outside",
              "get everyone out|get everybody out|get the crew out|get my crew out|get myself out|get us out|get people out",
              "exit", "evacuat*", "run away", "get away from", "i'm out|i am out|we're out|we are out|everyone's out|everybody's out|everyone is out|everybody is out",
              "out of the trench|out of the hole|out of the ditch|out of there",
              "leave the trench|leave the hole|leave the ditch|leave the area|leave that trench|leave right away|leave immediately|leave first|leave now|leave quickly",
              "leaving the trench|leaving the hole|leaving the ditch|leaving the area|leaving right away|leaving immediately|leaving first|leaving now",
              "up the ladder|up that ladder|up my ladder|up this ladder", "climb up|climbed up|climb right up|come back up|get back up", "climb the ladder|climb that ladder",
            ],
            es: [
              "salgo|sale|sales|salís|salga|salgan|salgamos|salimos|salí|saliendo|salir*|saldr*|salte|salite|sálgase|sálganse|sal de ahí|sal de la zanja", "ya afuera|ya fuera|desde afuera|desde fuera|estando afuera|estando fuera|fuera|afuera",
              "yo arriba|yo afuera|yo fuera|esté yo afuera", "ya arriba|ya estando arriba|estando arriba|estoy arriba|esté arriba|estemos arriba|estamos arriba|ya en la superficie",
              "evacu*", "me subo|subo|subimos|nos subimos|subirme|trepo|trepamos", "voy|vamos|corro|corremos|jalo|jalamos|todos|todo el mundo + para arriba|pa arriba", "^para arriba|pa arriba",
              "abandono la zanja|abandonamos la zanja|abandono el hoyo|dejo la zanja|dejo el hoyo", "me quito de|nos quitamos de|me voy de|nos vamos de|me alejo de|me retiro de + zanja|hoyo|lugar|área|ahí|allí", "me retiro|nos retiramos|me pelo|me largo|nos largamos|me piro",
            ],
            pt: [
              "saio|sai|saímos|saia|saiam|saindo|sair*", "já do lado de fora|já fora|já lá fora|já aqui fora|estando fora|estiver fora|estou fora|tô fora|estiver do lado de fora|estou do lado de fora",
              "só lá em cima|já lá em cima|já em cima|chegar lá em cima|estiver lá em cima|estou lá em cima|tô lá em cima|estiver em cima|estou em cima|tô em cima", "pra fora|para fora|fora da vala|fora do buraco|fora dali|fora de lá|caio fora|cai fora|cair fora|caímos fora|dou o fora|pulo fora|pular fora|pulamos fora|salto fora",
              "evacu*", "vazo|vazar|vazamos|me mando|sumo dali|sumo de lá", "subo|subimos|subir", "corro|corremos|vou|vamos|todo mundo + pra cima|para cima", "abandono a vala|largo a vala|deixo a vala|abandono o buraco|largo o buraco|deixo o buraco", "me retiro|nos retiramos",
            ],
            vi: [
              "ra ngoài|ra khỏi|đi ra|chạy ra|leo ra|bò ra|trèo ra|nhảy ra|thoát ra|thoát khỏi|rời khỏi|ra trước|ra liền|ra ngay",
              "ra cái đã|ra đã|vọt ra|phóng ra|bước ra|kéo nhau ra|dọt|chuồn|rút lui|rời hào|rời chỗ|rời đi|leo khỏi|thoát thân",
              "leo lên|trèo lên|đi lên|chạy lên|vọt lên|phóng lên|nhảy lên|bước lên|bò lên|thoát lên|rút lên|kéo nhau lên|lên khỏi|lên liền|lên ngay|lên mặt đất|lên bờ|lên trên|leo thang|ở trên rồi|đứng ngoài",
            ],
            zh: [
              "出来|出去|上来|上去|爬出|爬上|跑出|跑上|撤出|撤到|撤走|逃出|逃上|撤离|先撤|马上撤|赶紧撤|赶快撤|立刻撤|全撤|撤了|出沟|出坑|出了沟|出了坑|退出|跳出|钻出|走出|往外跑|往外爬|往外走|往外撤|往上爬|往上跑|往上走",
              "上到地面|到地面|上地面|上了地面|到上面|到外面|到了上面|到了外面|走人|逃命|保命",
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
        vi: ["dưới sàn|thấp hơn sàn|thấp hơn mép|thấp hơn mặt|thấp hơn nền|thấp hơn chỗ|feet thấp hơn|phân thấp hơn|mét thấp hơn|tấc thấp hơn|bên dưới|phía dưới", "cách tường|từ tường|chân thang"],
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
            zh: ["3英尺", "3呎", "3尺", "36英寸", "90厘米", "90公分", "1米"],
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
          "skip that|skip the|skip it|skip over|step over|jump over|avoid that rung|avoid the rung|avoid the broken|around it|away from that rung|away from the rung|away from that step|off that rung|off the rung",
          "carefully|careful + use|climb|go up", "use it careful*|climb careful*|climb it careful*|go careful*|use it anyway|use it slow*|climb slow*|keep using|keep climbing|hold on tight",
          "use it for now|use it until|use it one|one more time|just this once|in the meantime|use this one|use that one",
          "the one above|the one below|the next rung|next one up|the other rungs|another rung",
          "tape it|tie it|fix it myself|i fix it|i'll fix it|repair it myself",
        ],
        es: [
          "me salto|saltarme|saltar ese|brinco|brincar*|paso por encima|evito ese|evitar ese|piso los otros|piso el otro", "piso|uso|agarro|paso al + el de arriba|el de abajo|el siguiente|el que sigue|de arriba|siguiente",
          "uso|subo|usarla|subir|voy + con cuidado|despacio|despacito", "sigo usando|sigo usándola|la sigo usando|sigo subiendo",
          "uso esa|uso ésa|uso esta|uso ésta|la uso así|la uso igual|la uso mientras|la uso hasta|la uso por|la uso nomás|la uso de todos modos",
          "la amarro|la arreglo|arreglarla yo|cinta gris|cinta adhesiva|cinta de aislar|con cinta|le pongo cinta y|le pongo cinta para|le pongo tape",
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
              "don't|do not|not|won't|never|can't|cannot|wouldn't|shouldn't|ain't|aren't|isn't|nobody|nobody's|no one|no one's|stop + use|uses|used|using|climb|climbs|climbing|go up|goes up|going up|go on|goes on|going on|get on|gets on|getting on|step on|steps on|stand on|touch|touches|touching|go near|goes near|near it|near that|mess with|trust|set foot|hop on",
              "leave it alone|leave it be|leave that ladder|off limits|stay away from it|stay away from that ladder|keep away from it|keep off it|keep everyone off|keep everybody off|keep people off|keep the guys off",
              "stay off|out of service|out of use|another ladder|different ladder|new ladder|good ladder|other ladder",
              "grab|get|use|take|find|pick|bring|switch to + another one|a different one|a new one|a good one|the other one",
              "take it down|throw it away|throw it out|get rid of it|trash it|toss it|scrap it|bin it|bin the|lock it out|set it aside|put it aside|put it to the side|pull that ladder|pull it from|swap ladders|switch ladders|swap the ladder|replace the ladder|get another|grab another|use another|find another", "that one's done|it's done for|send it back|send it out",
            ],
            es: [
              "no|nunca|nadie|ni|tampoco|jamás|sin|dejo de|dejar de|dejen de|paro de + uso|use|usen|usa|usan|usamos|usar*|utiliz*|ocup*|agarr*|subo|suba|suban|sube|subimos|subir*|trepo|trepar*|toco|toca|toquen|tocar*|tocamos|pisar*|piso|pisa|pisen|trepa|trepes|subas|subes|subís|suban|confío|arriesgo|acerco|acerque*",
              "otra escalera|escalera nueva|escalera buena|fuera de servicio|de servicio|fuera de uso",
              "agarro|busco|uso|traigo|consigo|pido|tomo|cambio por + otra", "la quito|la quitamos|la retiro|la tiro|la cambio|la cambiamos|la boto|la aparto|la dejo a un lado|la dejo aparte|la saco|la bajo|la guardo|la hago a un lado|la mando a|la mando al|la regreso|la devuelvo|la llevo a|la pongo a un lado|la pongo aparte|cambio la escalera|cambio de escalera|a la basura",
            ],
            pt: [
              "não|nunca|ninguém|nem|jamais|paro de|parar de|deixo de + uso|use|usem|usa|usam|usamos|usar*|utiliz*|subo|suba|subam|sobe|subimos|subir*|mexo|mexer*|mexe|toco|tocar*|encosto|encosta|encostar*|piso|pisa|pise|pisem|pisar*|pego|pega|pegue|peguem|pegar*|confio|arrisco|chego perto|boto o pé|boto pé",
              "outra escada|escada nova|escada boa|fora de serviço|fora de uso|de uso|fica parada|fica de lado|fica encostada|isolo|isola|interdit*",
              "pego|busco|uso|trago|peço|troco por + outra", "troco a escada|troco de escada|troco ela|retiro ela|retiro a escada|tiro a escada|tiro ela|deixo ela de lado|deixo de lado|encosto ela|separo ela|separo a escada|jogo fora|jogo no lixo|pro lixo|descarto",
            ],
            vi: ["không|đừng|chưa|ngừng|ngưng|cấm|thôi|hổng|chẳng|chả|khỏi + dùng|sử dụng|xài|leo|trèo|bước lên|đi lên|đụng|đụng tới|rớ|đạp|động|mó", "thang khác|cái khác|đổi thang|thay thang|thay cái|thang mới|cái mới", "vứt|quăng|vất|liệng|dẹp|bỏ đi|bỏ thang|bỏ luôn|cất đi|để riêng|để qua một bên|qua một bên"],
            zh: [
              "不能|不要|不可以|不再|不会|不敢|别|停止|禁止|不得|不许|不准 + 用|使用|爬|踩|上去|碰", "不用它|不用这|不用那|不用梯子|不用坏|不用了|不爬|不使用|不上|别上|别爬|别用|停用|不碰|不去碰|不踩|不动它|碰都不碰|碰也不碰|别碰|别动|别踩|不让用|不让人用|不让人爬|不准用|不给用",
              "换一个|换一把|换梯子|换个|换把|换掉|换新的|换别的|用别的|拿别的|另一个|另一把|另外一把|扔掉|扔了|丢掉|撤走|收走|拿走|搬走|搬开|挪开|放一边|放到一边|搁一边|报废",
            ],
          },
        },
        {
          id: "tag-tell",
          label: { en: "Tag it or tell the supervisor", es: "Etiquetarla o avisar al supervisor", pt: "Etiquetar ou avisar o supervisor", vi: "Gắn thẻ hoặc báo giám sát", zh: "挂牌或告诉主管" },
          accept: {
            en: [...TELL.en, "tag*", "label*", "mark it|mark the ladder|marking it|flag it|write on it|sign on it|hang a sign|tape a sign|put a sign|put a tag|red tape"],
            es: [...TELL.es, "etiquet*", "la marco|marcarla|marco la escalera|marcar la escalera|pongo un letrero|pongo una señal|le pongo un tag|pongo el tag|tarjeta|letrero|cartel|cinta roja|le escribo|la señalo|la señalizo"],
            pt: [...TELL.pt, "etiquet*", "marco a escada|marcar a escada|marco ela|coloco uma placa|coloco um aviso|sinalizo|placa|cartaz|fita vermelha|fita zebrada|escrevo nela|identifico ela"],
            vi: [...TELL.vi, "gắn|treo|dán|đeo|cột|móc|để|đặt|ghi|đề|viết + thẻ|nhãn|bảng|biển|giấy|tag|tem|dây đỏ|băng đỏ|chữ", "đánh dấu|làm dấu"],
            zh: [...TELL.zh, "挂牌|挂上|挂个|挂红牌|贴标|贴上|贴个|贴张|写上|写个|标上|标出来|标明|标记|做标记|牌子|标签|红牌|红条|警示|做个记号|做记号"],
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
    en: "Not quite. Watch this part again.",
    es: "Todavía no. Vea esta parte otra vez.",
    pt: "Ainda não. Veja esta parte de novo.",
    vi: "Chưa đúng lắm. Xem lại phần này nhé.",
    zh: "还不太对。再看一遍这一段。",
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
