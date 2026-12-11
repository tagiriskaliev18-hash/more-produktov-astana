export type DishId =
  | 'forel'
  | 'semga-box'
  | 'ikra-kety'
  | 'okun'
  | 'krevetki'
  | 'midii'
  | 'kokteyl'
  | 'kalmar';

export type ProductCategory = 'chilled_fish' | 'seafood_deli';
export type CookMethod = 'boil' | 'steam' | 'skillet' | 'hearth' | 'kazan' | 'board';
export type StageKey = 'pack' | 'cook' | 'plated';

export interface RecipeStep {
  stepNumber: number;
  stage: StageKey;
  title: string;
  instruction: string;
  tempBadge: string;
  calloutLabel: string;
  calloutSub: string;
  calloutAnchor: 'pack' | 'cookware' | 'food' | 'garnish' | 'plate';
}

export interface DishRecipe {
  servings: string;
  difficulty: string;
  ingredients: string[];
  chefTip: string;
  steps: [RecipeStep, RecipeStep, RecipeStep, RecipeStep];
}

export interface DishProduct {
  id: DishId;
  category: ProductCategory;
  name: string;
  shortName: string;
  kzName: string;
  price: number;
  weight: string;
  piecesNote: string;
  cookTime: string;
  cookTemp: string;
  cookMethod: CookMethod;
  cookMethodLabel: string;
  tagline: string;
  composition: string;
  image: string;
  pouchColorHex: string;
  pouchAccentHex: string;
  pouchWindowBgHex: string;
  foodMeshName: string;
  plateMeshName: 'Plate_Bowl' | 'Plate_Flat' | 'Plate_Board';
  pieceCount: number;
  pieceScale?: number;
  garnishType:
    | 'butter_dill'
    | 'herb_pepper'
    | 'berries_honey'
    | 'onion_butter'
    | 'sesame_steam'
    | 'broth_herb'
    | 'sorpa_onion';
  recipe: DishRecipe;
}

export interface StoreHighlight {
  id: string;
  tag: string;
  title: string;
  summary: string;
  ctaLabel: string;
}

export const SHOP_INFO = {
  brandName: 'Море продуктов',
  taglineKz: 'Астана · Свежая рыба и икра',
  handle: '@more_produktovastana',
  followers: '500+',
  productsCount: '40+ позиций',
  founders: 'Семейная сеть морских деликатесов «Море продуктов»',
  legalSeller: 'Гастроном №1 · Магазин «Море продуктов» (Астана)',
  city: 'Астана',
  address: 'г. Астана, ул. Алихан Бокейхан, 16 (ЖК Asylym Prime, вход со стороны Бокейхана)',
  postalCode: '010000',
  lat: 51.107921,
  lng: 71.434624,
  hours: 'Ежедневно: 10:00–21:00 · Без выходных',
  halalBadge: 'Прямые поставки · Карелия & Камчатка',
  freeDeliveryNote: 'Быстрая доставка по Левому и Правому берегу Астаны',
  paymentNote: 'Kaspi Pay / QR · Наличные и перевод',
  loyaltyNote: 'Бесплатный самовывоз в ЖК Asylym Prime (Гастроном №1)',
  sisterShop: {
    name: 'И Рыба И Мясо · Уральск',
    handle: '@iribaimyasouralsk',
    url: 'https://tagiriskaliev18-hash.github.io/iriba-imyaso-uralsk/',
  },
  phones: {
    orders: { display: '+7 (701) 757-82-68', raw: '77017578268', label: 'Заказы и доставка' },
    alt: { display: '+7 (701) 075-88-88', raw: '77010758888', label: 'Витрина Гастронома №1' },
  },
  links: {
    instagram: 'https://www.instagram.com/more_produktovastana',
    whatsapp: 'https://wa.me/77017578268',
    twoGis: 'https://2gis.kz/astana/geo/70030076177541373',
    yandexMaps: 'https://yandex.kz/maps/?pt=71.434624,51.107921&z=17&l=map',
  },
} as const;

export const DISHES: DishProduct[] = [
  {
    id: 'forel',
    category: 'chilled_fish',
    name: 'Форель радужная тушка',
    shortName: 'Форель',
    kzName: 'Балғын бахтах · 5 100 ₸/кг',
    price: 5100,
    weight: '1 кг (тушка)',
    piecesNote: 'Целая потрошёная',
    cookTime: '22 мин',
    cookTemp: '190 °C',
    cookMethod: 'hearth',
    cookMethodLabel: 'Запекание в духовке',
    tagline: 'Сочная карельская форель на кости с лимоном, розмарином и сливочной глазурью.',
    composition: 'Охлаждённая радужная форель шоковой или ледовой сохранности, чистая потрошёная тушка',
    image: '/images/forel.jpg',
    pouchColorHex: '#0D2E4C',
    pouchAccentHex: '#E0482D',
    pouchWindowBgHex: '#FFFFFF',
    foodMeshName: 'Seafood_WholeFish',
    plateMeshName: 'Plate_Flat',
    pieceCount: 1,
    garnishType: 'butter_dill',
    recipe: {
      servings: '3–4 порции',
      difficulty: 'В духовке · 22 мин',
      ingredients: [
        'Тушка радужной форели — 1 кг',
        'Лимон свежий — 3–4 кружочка, укроп и петрушка',
        'Сливочное масло — 25 г, оливковое масло — 1 ст. л.',
        'Морская соль и свежемолотый белый перец',
      ],
      chefTip:
        'Сделайте три неглубоких надреза по спинке форели и вложите дольки лимона со сливочным маслом — рыба пропечётся равномерно за 22 минуты и останется нежной.',
      steps: [
        {
          stepNumber: 1,
          stage: 'pack',
          title: 'Достаём охлаждённую форель',
          instruction: 'Вынимаем целую тушку из фирменной термоупаковки «Море продуктов» и обсушиваем салфеткой.',
          tempBadge: '0…+2 °C · Свежий улов',
          calloutLabel: 'Форель тушка 5 100 ₸/кг',
          calloutSub: 'Упругое серебристое мясо',
          calloutAnchor: 'pack',
        },
        {
          stepNumber: 2,
          stage: 'cook',
          title: 'Натираем маслом, солью и перцем',
          instruction: 'Смазываем оливковым маслом, добавляем сливочные кусочки и зелень в брюшко тушки.',
          tempBadge: '190 °C · Духовка',
          calloutLabel: 'Ароматные травы и масло',
          calloutSub: 'Равномерное запекание без сухости',
          calloutAnchor: 'cookware',
        },
        {
          stepNumber: 3,
          stage: 'cook',
          title: 'Запекаем 20–22 минуты до хрустящей кожи',
          instruction: 'Доводим кожицу до румяного золотистого оттенка, пока нежное филе легко отделяется от кости.',
          tempBadge: '22 мин · Сочное филе',
          calloutLabel: 'Нежное розовое филе',
          calloutSub: 'Хрустящая запечённая корочка',
          calloutAnchor: 'food',
        },
        {
          stepNumber: 4,
          stage: 'plated',
          title: 'Подаём целиком со свежим укропом',
          instruction: 'Переносим на подогретое блюдо, украшаем зеленью и сбрызгиваем лимонным соком перед подачей.',
          tempBadge: 'Подача · Праздничный ужин',
          calloutLabel: 'Свежий укроп и масло',
          calloutSub: 'Идеально с печёным картофелем',
          calloutAnchor: 'garnish',
        },
      ],
    },
  },
  {
    id: 'semga-box',
    category: 'chilled_fish',
    name: 'Сёмга филе-бокс (стейки)',
    shortName: 'Сёмга бокс',
    kzName: 'Албырт филесі · 330 г бокс',
    price: 3200,
    weight: '330 г',
    piecesNote: '4 отборных куска',
    cookTime: '7–9 мин',
    cookTemp: '185 °C',
    cookMethod: 'skillet',
    cookMethodLabel: 'Обжарка или тартар',
    tagline: 'Мраморная норвежская сёмга ровными порциями — для быстрого стейка на сковороде и бранча.',
    composition: 'Филе атлантического лосося (сёмги), морская соль',
    image: '/images/semga-box.jpg',
    pouchColorHex: '#0E7C90',
    pouchAccentHex: '#F26B3A',
    pouchWindowBgHex: '#FFFFFF',
    foodMeshName: 'Seafood_SalmonFillet',
    plateMeshName: 'Plate_Board',
    pieceCount: 4,
    garnishType: 'herb_pepper',
    recipe: {
      servings: '2–3 порции',
      difficulty: 'Быстро · 8 мин',
      ingredients: [
        'Сёмга бокс «Море продуктов» — 330 г (4 порционных кусочка)',
        'Сливочное масло — 20 г, веточка зелени',
        'Щепотка морской соли и чёрный перец',
      ],
      chefTip:
        'Обжаривайте филе кожей вниз на хорошо разогретой сковороде 4 минуты и лишь на последнюю минуту переверните — внутри останется сочная текстура сувид.',
      steps: [
        {
          stepNumber: 1,
          stage: 'pack',
          title: 'Открываем бокс со свежей сёмгой',
          instruction: 'Достаём охлаждённые ломти мраморной сёмги из фирменного бокса «Море продуктов».',
          tempBadge: '330 г · 3 200 ₸',
          calloutLabel: 'Бокс сёмги 330 г',
          calloutSub: 'Удобная нарезка без костей',
          calloutAnchor: 'pack',
        },
        {
          stepNumber: 2,
          stage: 'cook',
          title: 'Разогреваем сковороду со сливочным маслом',
          instruction: 'Выкладываем кусочки на горячую сковороду до лёгкого шипения сливочного масла.',
          tempBadge: '185 °C · Сковорода',
          calloutLabel: 'Золотистая корочка',
          calloutSub: 'Быстрая обжарка по 3 мин',
          calloutAnchor: 'cookware',
        },
        {
          stepNumber: 3,
          stage: 'cook',
          title: 'Глазируем в ароматном соусе 4 минуты',
          instruction: 'Поливаем сёмгу растопленным маслом с зеленью для бархатного глянца.',
          tempBadge: '7–9 мин · Средний жар',
          calloutLabel: 'Мраморное филе сёмги',
          calloutSub: 'Тает во рту, богато Омега-3',
          calloutAnchor: 'food',
        },
        {
          stepNumber: 4,
          stage: 'plated',
          title: 'Подаём на дубовой доске со свежей зеленью',
          instruction: 'Раскладываем горячие стейки на доске с перцем и зеленью к завтраку или ужину.',
          tempBadge: 'Подача · На доске',
          calloutLabel: 'Душистая зелень и перец',
          calloutSub: 'Готово за 8 минут',
          calloutAnchor: 'garnish',
        },
      ],
    },
  },
  {
    id: 'ikra-kety',
    category: 'seafood_deli',
    name: 'Икра кеты дальневосточная',
    shortName: 'Икра кеты',
    kzName: 'Кета уылдырығы · 100 г',
    price: 8500,
    weight: '100 г',
    piecesNote: 'Крупная малосольная',
    cookTime: '3 мин',
    cookTemp: 'Охлажд.',
    cookMethod: 'board',
    cookMethodLabel: 'Холодная подача / тарталетки',
    tagline: 'Крупные янтарные икринки одна к одной без лишней влаги — премиальный вкус Камчатки.',
    composition: 'Икра кеты зернистая слабосолёная (вылов текущего сезона)',
    image: '/images/ikra-kety.jpg',
    pouchColorHex: '#C7351F',
    pouchAccentHex: '#F3B844',
    pouchWindowBgHex: '#FFF6E8',
    foodMeshName: 'Seafood_Caviar',
    plateMeshName: 'Plate_Flat',
    pieceCount: 5,
    garnishType: 'butter_dill',
    recipe: {
      servings: '5–8 канапе',
      difficulty: 'Фуршет · 3 мин',
      ingredients: [
        'Икра кеты «Море продуктов» — 1 баночка (100 г)',
        'Поджаренные мини-тосты бриошь или тарталетки — 5 шт.',
        'Сливочное масло 82,5% и веточки свежего укропа',
      ],
      chefTip:
        'Подавайте икру слегка охлаждённой (+4 °C) на хрустящей тёплой гренке с тонким слоем сливочного масла — контраст температур раскрывает ореховый вкус.',
      steps: [
        {
          stepNumber: 1,
          stage: 'pack',
          title: 'Открываем отборную икру кеты',
          instruction: 'Достаём охлаждённую икру крупного зерна с ярким янтарным блеском без горечи.',
          tempBadge: '+2…+4 °C · Свежий улов',
          calloutLabel: 'Икра кеты 8 500 ₸',
          calloutSub: 'Сухая крупная икринка к икринке',
          calloutAnchor: 'pack',
        },
        {
          stepNumber: 2,
          stage: 'cook',
          title: 'Выкладываем хрустящие гренки на блюдо',
          instruction: 'Готовим тёплые золотистые тосты со сливочным маслом на сервировочной доске.',
          tempBadge: 'Хрустящая основа · Бриошь',
          calloutLabel: 'Тосты со сливочным маслом',
          calloutSub: 'Нежная основа для икры',
          calloutAnchor: 'cookware',
        },
        {
          stepNumber: 3,
          stage: 'cook',
          title: 'Щедро выкладываем янтарные икринки',
          instruction: 'Накладываем крупную икру горкой на каждый тост, сохраняя каждую икринку целой.',
          tempBadge: 'Премиум-подача · 100 г',
          calloutLabel: 'Крупная икра кеты',
          calloutSub: 'Насыщенный сливочный вкус',
          calloutAnchor: 'food',
        },
        {
          stepNumber: 4,
          stage: 'plated',
          title: 'Украшаем укропом и подаём к столу',
          instruction: 'Добавляем мелкие веточки укропа и переносим тарелку канапе прямо к праздничному столу.',
          tempBadge: 'Подача · Сразу на стол',
          calloutLabel: 'Свежий укроп и масло',
          calloutSub: 'Украшение любого дастархана',
          calloutAnchor: 'garnish',
        },
      ],
    },
  },
  {
    id: 'okun',
    category: 'chilled_fish',
    name: 'Морской окунь без головы',
    shortName: 'Морской окунь',
    kzName: 'Теңіз алабұғасы · 4 100 ₸/кг',
    price: 4100,
    weight: '1 кг',
    piecesNote: 'Без головы б/г',
    cookTime: '12 мин',
    cookTemp: '190 °C',
    cookMethod: 'skillet',
    cookMethodLabel: 'Хрустящая жарка',
    tagline: 'Сочное белое мясо почти без мелких костей с румяной золотистой панировкой.',
    composition: 'Морской окунь потрошёный без головы (б/г), морской заморозки',
    image: '/images/okun.jpg',
    pouchColorHex: '#155B7E',
    pouchAccentHex: '#F3B844',
    pouchWindowBgHex: '#FFFFFF',
    foodMeshName: 'Seafood_Cutlet',
    plateMeshName: 'Plate_Flat',
    pieceCount: 6,
    garnishType: 'herb_pepper',
    recipe: {
      servings: '3–4 порции',
      difficulty: 'Легко · 12 мин',
      ingredients: [
        'Морской окунь б/г «Море продуктов» — 1 кг',
        'Кукурузная или пшеничная мука для лёгкой панировки',
        'Растительное масло, лимон, зелень',
      ],
      chefTip:
        'Перед жаркой обваляйте порции окуня в тонком слое муки с щепоткой куркумы и соли — получится ресторанная золотистая корочка.',
      steps: [
        {
          stepNumber: 1,
          stage: 'pack',
          title: 'Берём очищенного морского окуня б/г',
          instruction: 'Тушки уже почищены без головы — остаётся промыть, промокнуть полотенцем и нарезать на порции.',
          tempBadge: '4 100 ₸/кг · Без головы',
          calloutLabel: 'Морской окунь б/г',
          calloutSub: 'Сладковатое белое мясо',
          calloutAnchor: 'pack',
        },
        {
          stepNumber: 2,
          stage: 'cook',
          title: 'Выкладываем на горячую сковороду',
          instruction: 'Разогреваем масло до 190 °C и кладём запанированные кусочки филе в один слой.',
          tempBadge: '190 °C · Золотистый жар',
          calloutLabel: 'Горячая сковорода',
          calloutSub: 'Быстрая хрустящая корочка',
          calloutAnchor: 'cookware',
        },
        {
          stepNumber: 3,
          stage: 'cook',
          title: 'Обжариваем до янтарного хруста',
          instruction: 'Держим по 4–5 минут с каждой стороны до рассыпчатого сочного мяса внутри.',
          tempBadge: '10–12 мин · Румянец',
          calloutLabel: 'Хрустящая корочка',
          calloutSub: 'Минимум костей — удобно детям',
          calloutAnchor: 'food',
        },
        {
          stepNumber: 4,
          stage: 'plated',
          title: 'Подаём со свежим укропом и перцем',
          instruction: 'Выкладываем горячую рыбу на белую тарелку, посыпаем зеленью и сбрызгиваем лимоном.',
          tempBadge: 'Подача · С долькой лимона',
          calloutLabel: 'Зелень и чёрный перец',
          calloutSub: 'Хрустит снаружи, нежно внутри',
          calloutAnchor: 'garnish',
        },
      ],
    },
  },
  {
    id: 'krevetki',
    category: 'seafood_deli',
    name: 'Креветки Эквадор в чесночном масле',
    shortName: 'Креветки Эквадор',
    kzName: 'Патша асшаяндары · 250 г',
    price: 2665,
    weight: '250 г',
    piecesNote: 'Крупные королевские',
    cookTime: '5 мин',
    cookTemp: '185 °C',
    cookMethod: 'skillet',
    cookMethodLabel: 'Быстрый прогрев с чесноком',
    tagline: 'Упругие королевские креветки в чесночном масле и морском рассоле — готовы за 5 минут.',
    composition: 'Королевские креветки (Эквадор), масло растительное, чеснок, укроп',
    image: '/images/krevetki.jpg',
    pouchColorHex: '#D84E28',
    pouchAccentHex: '#F3C644',
    pouchWindowBgHex: '#FFFFFF',
    foodMeshName: 'Seafood_Shrimp',
    plateMeshName: 'Plate_Bowl',
    pieceCount: 10,
    garnishType: 'herb_pepper',
    recipe: {
      servings: '2–3 порции',
      difficulty: 'Молниеносно · 5 мин',
      ingredients: [
        'Креветки Эквадор / «Меридиан» — 1 упаковка (250 г)',
        'Сливочное масло — 20 г, 2 зубчика чеснока',
        'Петрушка, свежемолотый перец и долька лимона',
      ],
      chefTip:
        'Не передерживайте креветки на огне: 2–3 минуты в горячем чесночном масле — и мясо останется плотным и сладковатым.',
      steps: [
        {
          stepNumber: 1,
          stage: 'pack',
          title: 'Открываем отборные креветки',
          instruction: 'Достаём крупные упругие креветки из вакуумной пачки или баночки «Меридиан».',
          tempBadge: '250 г · 2 665 ₸',
          calloutLabel: 'Королевские креветки',
          calloutSub: 'Калибр Эквадор · Упругое мясо',
          calloutAnchor: 'pack',
        },
        {
          stepNumber: 2,
          stage: 'cook',
          title: 'Растапливаем масло с чесноком',
          instruction: 'Разогреваем сковороду со сливочным маслом и выкладываем креветки в один слой.',
          tempBadge: '185 °C · Чесночное масло',
          calloutLabel: 'Чесночный аромат',
          calloutSub: 'Лёгкое золотистое шипение',
          calloutAnchor: 'cookware',
        },
        {
          stepNumber: 3,
          stage: 'cook',
          title: 'Прогреваем 3 минуты с зеленью',
          instruction: 'Быстро переворачиваем, чтобы каждая креветка впитала глянец чесночно-лимонного масла.',
          tempBadge: '3–5 мин · Не пересушить',
          calloutLabel: 'Яркая глазурь на панцире',
          calloutSub: 'Сладкое нежное мясо внутри',
          calloutAnchor: 'food',
        },
        {
          stepNumber: 4,
          stage: 'plated',
          title: 'Подаём в глубокой пиале со свежей зеленью',
          instruction: 'Выкладываем горячие креветки с ароматным маслом и мелко рубленой зеленью.',
          tempBadge: 'Подача · С хрустящим багетом',
          calloutLabel: 'Зелень и чёрный перец',
          calloutSub: 'Прекрасная закуска или паста',
          calloutAnchor: 'garnish',
        },
      ],
    },
  },
  {
    id: 'midii',
    category: 'seafood_deli',
    name: 'Мидии «Меридиан» с вялеными томатами',
    shortName: 'Мидии Меридиан',
    kzName: 'Мидиялар · 200 г',
    price: 2825,
    weight: '200 г',
    piecesNote: 'С вялеными томатами',
    cookTime: '4 мин',
    cookTemp: '175 °C',
    cookMethod: 'skillet',
    cookMethodLabel: 'Закуска или тёплая паста',
    tagline: 'Крупные чилийские мидии в пряном оливковом масле с вялеными томатами и чесноком.',
    composition: 'Мясо мидий, вяленые томаты, оливковое и подсолнечное масло, специи',
    image: '/images/midii.jpg',
    pouchColorHex: '#1F4B6E',
    pouchAccentHex: '#E0482D',
    pouchWindowBgHex: '#FFFFFF',
    foodMeshName: 'Seafood_Mussel',
    plateMeshName: 'Plate_Flat',
    pieceCount: 7,
    garnishType: 'herb_pepper',
    recipe: {
      servings: '2 порции',
      difficulty: 'Элементарно · 4 мин',
      ingredients: [
        'Мидии «Меридиан» с вялеными томатами — 1 уп. (200 г)',
        'Белый багет или спагетти — по желанию',
        'Укроп, петрушка, лимон',
      ],
      chefTip:
        'Не выливайте ароматное масло из упаковки: прогрейте в нём мидии 2 минуты или макайте туда поджаренный багет!',
      steps: [
        {
          stepNumber: 1,
          stage: 'pack',
          title: 'Открываем упаковку мидий «Меридиан»',
          instruction: 'Крупные отборные мидии уже готовы — они пропитаны вялеными томатами и пряными травами.',
          tempBadge: '200 г · 2 825 ₸',
          calloutLabel: 'Мидии с вялеными томатами',
          calloutSub: 'Пряное средиземноморское масло',
          calloutAnchor: 'pack',
        },
        {
          stepNumber: 2,
          stage: 'cook',
          title: 'Слегка прогреваем в пряном масле',
          instruction: 'Выкладываем на тёплую сковороду на пару минут, чтобы раскрылся букет базилика и томатов.',
          tempBadge: '175 °C · Аромат специй',
          calloutLabel: 'Томатное масло',
          calloutSub: 'Быстрый ресторанный соус',
          calloutAnchor: 'cookware',
        },
        {
          stepNumber: 3,
          stage: 'cook',
          title: 'Соединяем со специями',
          instruction: 'Прогреваем 2–3 минуты — мясо мидий остаётся сочным, мягким и насыщенным.',
          tempBadge: '4 мин · Нежная текстура',
          calloutLabel: 'Отборные крупные мидии',
          calloutSub: 'Яркий вкус с вяленым томатом',
          calloutAnchor: 'food',
        },
        {
          stepNumber: 4,
          stage: 'plated',
          title: 'Подаём в глубокой пиале',
          instruction: 'Перекладываем на блюдо, посыпаем свежим перцем и укропом.',
          tempBadge: 'Подача · Тёплой закуской',
          calloutLabel: 'Зелень и душистый перец',
          calloutSub: 'Как в приморском бистро',
          calloutAnchor: 'garnish',
        },
      ],
    },
  },
  {
    id: 'kokteyl',
    category: 'seafood_deli',
    name: 'Морской коктейль «Меридиан»',
    shortName: 'Морской коктейль',
    kzName: 'Теңіз коктейлі · 200 г',
    price: 1900,
    weight: '200 г',
    piecesNote: 'Креветка · кальмар · мидии',
    cookTime: '6 мин',
    cookTemp: '185 °C',
    cookMethod: 'kazan',
    cookMethodLabel: 'В сотейнике или казане',
    tagline: 'Классический микс морепродуктов в пряном масле и рассоле — для ризотто, пасты и салатов.',
    composition: 'Кальмар, мидии, креветки, осьминоги, масло с пряностями',
    image: '/images/kokteyl.jpg',
    pouchColorHex: '#0B6477',
    pouchAccentHex: '#F0BA40',
    pouchWindowBgHex: '#FFF6DC',
    foodMeshName: 'Seafood_Shrimp',
    plateMeshName: 'Plate_Bowl',
    pieceCount: 10,
    garnishType: 'broth_herb',
    recipe: {
      servings: '2–3 порции',
      difficulty: 'Быстро · 6 мин',
      ingredients: [
        'Морской коктейль «Меридиан» — 1 уп. (200 г)',
        'Сливки 20% — 120 мл, чеснок — 1 зубчик',
        'Свежая зелень и щепотка прованских трав',
      ],
      chefTip:
        'Соедините морской коктейль со сливками прямо в сотейнике — через 4 минуты готов густой морской соус к любой пасте.',
      steps: [
        {
          stepNumber: 1,
          stage: 'pack',
          title: 'Открываем морской коктейль «Меридиан»',
          instruction: 'Внутри креветки, кольца кальмара и мидии — очищены и замаринованы в специях.',
          tempBadge: '200 г · 1 900 ₸',
          calloutLabel: 'Морской микс «Меридиан»',
          calloutSub: 'Готовый баланс 4 морепродуктов',
          calloutAnchor: 'pack',
        },
        {
          stepNumber: 2,
          stage: 'cook',
          title: 'Перекладываем в разогретый сотейник',
          instruction: 'Добавляем пряный томатно-сливочный соус и прогреваем морепродукты без бурного кипения.',
          tempBadge: '185 °C · Пряный соус',
          calloutLabel: 'Томатный или сливочный соус',
          calloutSub: 'Быстрое томление без резиновости',
          calloutAnchor: 'cookware',
        },
        {
          stepNumber: 3,
          stage: 'cook',
          title: 'Томим 4 минуты до глянца',
          instruction: 'Каждый морепродукт равномерно покрывается ароматным соусом и остаётся нежным.',
          tempBadge: '6 мин · Готово',
          calloutLabel: 'Сочные морепродукты',
          calloutSub: 'Идеально с пастой или рисом',
          calloutAnchor: 'food',
        },
        {
          stepNumber: 4,
          stage: 'plated',
          title: 'Подаём в горячей пиале с зеленью',
          instruction: 'Перекладываем в пиалу, украшаем свежим луком и кинзой перед подачей.',
          tempBadge: 'Подача · Горячим',
          calloutLabel: 'Зелёный лук и свежая зелень',
          calloutSub: 'Яркий насыщенный соус',
          calloutAnchor: 'garnish',
        },
      ],
    },
  },
  {
    id: 'kalmar',
    category: 'seafood_deli',
    name: 'Кальмар (кольца и щупальца) «Меридиан»',
    shortName: 'Кальмар',
    kzName: 'Кальмар · 200 г',
    price: 2030,
    weight: '200 г',
    piecesNote: 'Нежные кольца в рассоле',
    cookTime: '4 мин',
    cookTemp: '190 °C',
    cookMethod: 'skillet',
    cookMethodLabel: 'Обжарка или холодная подача',
    tagline: 'Упругие сладковатые кольца и щупальца кальмара в масле с травами — готовы без чистки.',
    composition: 'Кольца и щупальца кальмара, растительное масло, пряные травы',
    image: '/images/kalmar.jpg',
    pouchColorHex: '#133C8E',
    pouchAccentHex: '#4ED3E6',
    pouchWindowBgHex: '#FFFFFF',
    foodMeshName: 'Seafood_SquidRing',
    plateMeshName: 'Plate_Flat',
    pieceCount: 9,
    garnishType: 'herb_pepper',
    recipe: {
      servings: '2 порции',
      difficulty: 'Очень быстро · 4 мин',
      ingredients: [
        'Кальмар «Меридиан» — 1 уп. (200 г)',
        'Чеснок — 1 зубчик, долька лимона',
        'Укроп, петрушка, свежемолотый перец',
      ],
      chefTip:
        'Кальмары уже бланшированы и замаринованы: достаточно прогреть их 90 секунд на горячей сковороде или подать прямо к свежему салату.',
      steps: [
        {
          stepNumber: 1,
          stage: 'pack',
          title: 'Открываем упаковку кальмара',
          instruction: 'Ровные перламутровые кольца и щупальца уже очищены от плёнок и нарезаны.',
          tempBadge: '200 г · 2 030 ₸',
          calloutLabel: 'Кальмар «Меридиан»',
          calloutSub: 'Полностью очищенный и нежный',
          calloutAnchor: 'pack',
        },
        {
          stepNumber: 2,
          stage: 'cook',
          title: 'Быстро припускаем на горячем масле',
          instruction: 'Выкладываем на горячую сковороду с чесноком для лёгкой золотистой нотки.',
          tempBadge: '190 °C · Быстрая обжарка',
          calloutLabel: 'Чесночно-травяное масло',
          calloutSub: 'Раскрывает морской вкус',
          calloutAnchor: 'cookware',
        },
        {
          stepNumber: 3,
          stage: 'cook',
          title: 'Обжариваем буквально 2 минуты',
          instruction: 'Кольца приобретают аппетитный блеск и остаются максимально мягкими.',
          tempBadge: '2–3 мин · Сверхмягкий',
          calloutLabel: 'Перламутровые кольца кальмара',
          calloutSub: 'Высокий белок, минимум калорий',
          calloutAnchor: 'food',
        },
        {
          stepNumber: 4,
          stage: 'plated',
          title: 'Подаём на тарелке с укропом и перцем',
          instruction: 'Выкладываем горкой, посыпаем свежим перцем, зеленью и подаём с лимоном.',
          tempBadge: 'Подача · С лимоном',
          calloutLabel: 'Укроп и чёрный перец',
          calloutSub: 'Готово за пару минут',
          calloutAnchor: 'garnish',
        },
      ],
    },
  },
];

export const STORE_HIGHLIGHTS: StoreHighlight[] = [
  {
    id: 'astana-chilled',
    tag: 'Свежие поставки',
    title: 'Форель 5 100 ₸/кг и бокс сёмги 3 200 ₸',
    summary:
      'Охлаждённая радужная форель и порционное филе норвежской сёмги (330 г) без костей прямо с витрины Гастронома №1.',
    ctaLabel: 'Уточнить привоз в WhatsApp',
  },
  {
    id: 'astana-caviar',
    tag: 'Малосольная',
    title: 'Красная икра кеты от 8 500 ₸',
    summary:
      'Крупное отборное зерно без лишней влаги и горечи, а также линейка морепродуктов «Меридиан» (мидии, морской коктейль, кальмар).',
    ctaLabel: 'Проверить наличие в WhatsApp',
  },
  {
    id: 'astana-delivery',
    tag: 'ЖК Asylym Prime',
    title: 'Самовывоз на Бокейхана, 16 и доставка',
    summary:
      'Открыты ежедневно 10:00–21:00 без выходных (вход со стороны Бокейхана). Быстрая отправка по Астане в термопакетах день в день.',
    ctaLabel: 'Заказать доставку в WhatsApp',
  },
];

export const RECIPE_SPOTLIGHTS = DISHES;

export function formatTenge(amount: number): string {
  return `${amount.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' ')} ₸`;
}

export function buildWhatsAppDishOrderUrl(dish: DishProduct): string {
  const msg = `Здравствуйте! Пишу с сайта «Море продуктов» (Астана). Подскажите, пожалуйста, по наличию: ${dish.name} (${formatTenge(dish.price)}).`;
  return `${SHOP_INFO.links.whatsapp}?text=${encodeURIComponent(msg)}`;
}

export function buildWhatsAppInquiryUrl(dish?: DishProduct): string {
  if (dish) return buildWhatsAppDishOrderUrl(dish);
  const msg =
    'Здравствуйте! Подскажите по свежему привозу в магазине «Море продуктов» (ул. Алихан Бокейхан, 16, ЖК Asylym Prime).';
  return `${SHOP_INFO.links.whatsapp}?text=${encodeURIComponent(msg)}`;
}
