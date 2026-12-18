import type {
  MusicTrackData,
  MysteryGiftData,
  SnowGlobeData,
  WishCardData,
} from '../types/christmas';

export const HERO_COPY = {
  eyebrow: 'Winter Solstice Atelier · Noel Edition',
  heading: 'MERRY CHRISTMAS',
  subheading: 'May Your Christmas Be Filled With Magic, Love & Happiness',
  vietnameseLine: 'Chúc bạn một mùa Giáng Sinh an lành, ấm áp và tràn ngập hạnh phúc.',
  ctaLabel: 'OPEN YOUR CHRISTMAS GIFT',
} as const;

export const WISHES_COPY = {
  eyebrow: 'Handcrafted Season Greetings',
  heading: 'A LITTLE CHRISTMAS MAGIC FOR YOU',
  introVi:
    'Giáng Sinh không chỉ là ánh đèn lung linh hay những món quà xinh xắn. Đó còn là thời khắc để yêu thương, sẻ chia và trân trọng những người quan trọng trong cuộc sống.',
} as const;

export const FINALE_COPY = {
  quote: 'WHEREVER YOU ARE, MAY THE MAGIC OF CHRISTMAS FIND YOU.',
  salutation: 'MERRY CHRISTMAS & HAPPY NEW YEAR!',
  subtitleVi: 'Cảm ơn vì đã ghé qua khu rừng đêm lấp lánh ánh vàng này.',
} as const;

export const WISH_CARDS: WishCardData[] = [
  {
    id: 'wish-red-velvet',
    theme: 'red-velvet',
    label: 'Thiệp Nhung Đỏ Hoàng Gia',
    coverTitle: 'Crimson Velvet',
    coverSubtitle: 'Tình Yêu & Sự Ấm Áp',
    wishHeading: 'Ấm Áp Đêm Đông',
    wishVi:
      'Mong rằng giữa những ngày se lạnh cuối năm, trái tim bạn luôn có một ngọn lửa ấm áp, có người thương bên cạnh và nụ cười dịu dàng trên môi.',
    wishEn: 'May warmth linger in your home and tender joy stay close to your heart.',
    signature: 'With Love, Noel Atelier',
  },
  {
    id: 'wish-emerald',
    theme: 'emerald',
    label: 'Thiệp Xanh Lục Bảo',
    coverTitle: 'Emerald Pine',
    coverSubtitle: 'Bình An & Hy Vọng',
    wishHeading: 'Bình An Trọn Vẹn',
    wishVi:
      'Chúc những bộn bề của năm cũ nhẹ nhàng lùi lại phía sau, nhường chỗ cho sự bình yên sâu lắng và những khởi đầu xanh tươi rạng rỡ nhất.',
    wishEn: 'Peaceful nights, gentle mornings, and bright new horizons ahead.',
    signature: 'Evergreen Blessings',
  },
  {
    id: 'wish-champagne-gold',
    theme: 'champagne-gold',
    label: 'Thiệp Vàng Champagne',
    coverTitle: 'Champagne Gold',
    coverSubtitle: 'Rực Rỡ & Thành Công',
    wishHeading: 'Tỏa Sáng Rực Rỡ',
    wishVi:
      'Nguyện chúc mọi ước mơ bạn ấp ủ sẽ lấp lánh thành hiện thực, để mỗi ngày trôi qua đều đáng nhớ như ánh vàng đêm Giáng Sinh.',
    wishEn: 'May every quiet dream turn into golden light in the coming year.',
    signature: 'Golden Season Wishes',
  },
  {
    id: 'wish-snow-pine',
    theme: 'snow-pine',
    label: 'Thiệp Tuyết & Lá Thông',
    coverTitle: 'Winter Frost',
    coverSubtitle: 'Kỳ Diệu & Tri Ân',
    wishHeading: 'Điều Kỳ Diệu Nhỏ',
    wishVi:
      'Cảm ơn bạn vì đã là một phần đẹp đẽ của thế giới này. Chúc bạn một mùa lễ hội tràn ngập những bất ngờ ngọt ngào và phút giây đoàn viên.',
    wishEn: 'May quiet snowfall bring wonder, gratitude, and unforgettable memories.',
    signature: 'Under the Winter Stars',
  },
];

export const MYSTERY_GIFTS: MysteryGiftData[] = [
  {
    id: 'gift-crimson',
    title: 'Hộp Quà Nhung Đỏ',
    boxColor: '#8B0000',
    ribbonColor: '#D4AF37',
    accentHex: '#F6E29D',
    scale: [1.08, 1.0, 1.08],
    position: [-2.75, -0.05, 0.25],
    rotationY: 0.24,
    badge: 'Gift I · Crimson Edition',
    heading: 'Bình An & Hạnh Phúc',
    messageVi:
      'Món quà đầu tiên gửi đến bạn là một giấc ngủ thật sâu, một buổi sáng thức dậy không âu lo và trái tim luôn tràn đầy yêu thương.',
    messageEn: 'Wrapped in crimson velvet: endless peace and gentle joy.',
  },
  {
    id: 'gift-emerald',
    title: 'Hộp Quà Lục Bảo',
    boxColor: '#064E3B',
    ribbonColor: '#F6E29D',
    accentHex: '#6EE7B7',
    scale: [0.92, 1.24, 0.92],
    position: [-0.92, 0.08, -0.15],
    rotationY: -0.18,
    badge: 'Gift II · Emerald Edition',
    heading: 'May Mắn & Khởi Đầu Mới',
    messageVi:
      'Chúc bạn bước sang năm mới với đôi mắt lấp lánh tò mò, tinh thần vững vàng và những cơ hội bất ngờ gõ cửa đúng lúc.',
    messageEn: 'Sealed in emerald silk: fortunate paths and fresh beginnings.',
  },
  {
    id: 'gift-champagne',
    title: 'Hộp Quà Vàng Ánh Kim',
    boxColor: '#C59B27',
    ribbonColor: '#8B0000',
    accentHex: '#FFFDF7',
    scale: [1.14, 0.88, 1.02],
    position: [0.98, -0.1, 0.3],
    rotationY: 0.14,
    badge: 'Gift III · Champagne Edition',
    heading: 'Ánh Sáng & Niềm Vui',
    messageVi:
      'Dù bạn đang ở bất cứ đâu, mong rằng luôn có những khoảnh khắc khiến bạn mỉm cười thật tươi và thấy cuộc đời thật dịu dàng.',
    messageEn: 'Bound in champagne gold: radiant celebrations and bright laughter.',
  },
  {
    id: 'gift-midnight',
    title: 'Hộp Quà Đêm Sao',
    boxColor: '#102849',
    ribbonColor: '#D4AF37',
    accentHex: '#93C5FD',
    scale: [0.96, 1.08, 0.96],
    position: [2.75, 0.0, -0.05],
    rotationY: -0.26,
    badge: 'Gift IV · Midnight Edition',
    heading: 'Tri Ân & Gắn Kết',
    messageVi:
      'Quà quý nhất của mùa Giáng Sinh không nằm trong giấy gói, mà ở những cái ôm ấm áp và những người vẫn luôn nhớ đến nhau.',
    messageEn: 'Crowned with starlight: cherished bonds that outshine winter nights.',
  },
];

export const MUSIC_TRACKS: MusicTrackData[] = [
  {
    id: 'jingle-bells',
    title: 'Jingle Bells (Music Box)',
    composer: 'James Lord Pierpont',
    tempoBpm: 126,
  },
  {
    id: 'silent-night',
    title: 'Silent Night (Celesta)',
    composer: 'Franz Xaver Gruber',
    tempoBpm: 92,
  },
  {
    id: 'wish-merry',
    title: 'We Wish You a Merry Christmas',
    composer: 'Traditional English Carol',
    tempoBpm: 132,
  },
];

export const SNOW_GLOBES: SnowGlobeData[] = [
  {
    id: 'globe-village',
    sceneType: 'village',
    editionLabel: 'Góc Nhìn I · 120°',
    titleEn: 'Alpine Village Hearth',
    titleVi: 'Ngôi Làng Đêm Tuyết',
    descriptionVi:
      'Ngôi nhà gỗ mái tuyết với ống khói tỏa khói ấm, cửa sổ phát sáng, người tuyết nhỏ và hàng thông phủ sương ở sườn đông của quả cầu pha lê.',
    quoteEn: 'Warm hearthlight glowing softly beneath midnight snow.',
    position: [-2.85, 0, 0.25],
    azimuthAngle: (Math.PI * 2) / 3,
  },
  {
    id: 'globe-castle',
    sceneType: 'castle',
    editionLabel: 'Góc Nhìn II · 0°',
    titleEn: 'Moonlit Starlight Castle',
    titleVi: 'Lâu Đài Ánh Trăng',
    descriptionVi:
      'Tòa lâu đài đá trên đỉnh núi tuyết với tháp nhọn phủ băng, cầu đá vòm và mặt hồ đóng băng lấp lánh hướng chính diện.',
    quoteEn: 'Where winter castles whisper old fairy tales in golden light.',
    position: [0, 0.15, -0.35],
    azimuthAngle: 0,
  },
  {
    id: 'globe-cathedral',
    sceneType: 'cathedral',
    editionLabel: 'Góc Nhìn III · 240°',
    titleEn: 'Grand Cathedral Tree',
    titleVi: 'Quảng Trường Cây Thông',
    descriptionVi:
      'Cây thông Giáng Sinh rực rỡ dây kim tuyến vàng xoắn ốc giữa quảng trường lát đá, thắp sáng bởi đèn đường cổ điển và hộp quà nhung.',
    quoteEn: 'A miniature cathedral of evergreen, gold, and quiet wonder.',
    position: [2.85, 0, 0.25],
    azimuthAngle: -(Math.PI * 2) / 3,
  },
];
