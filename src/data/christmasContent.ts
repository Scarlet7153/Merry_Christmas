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
    symbol: '♥',
    label: 'Thiệp Nhung Đỏ Hoàng Gia',
    coverTitle: 'Crimson Velvet',
    coverSubtitle: 'Tình Yêu & Sự Ấm Áp',
    wishHeading: 'Ấm Áp Đêm Đông',
    wishVi:
      'Ngoài khung cửa sổ vòm kia, tuyết đêm Giáng Sinh vẫn rơi lặng lẽ qua từng tán thông phủ bạc. Nhưng ngay lúc này, bên lò sưởi gạch nung đang cháy bập bùng từng tia lửa hổ phách ấm áp, mong bạn hãy đặt xuống những tất bật của một năm dài đã qua. Hãy để hơi ấm từ ánh lửa hồng hong khô những mệt mỏi, để tiếng củi nổ lách tách và tách cacao nóng sưởi dịu bàn tay lạnh giá. Dù ngoài kia mùa đông có dài đến đâu, trong căn phòng nhỏ này vẫn luôn có một ngọn lửa được giữ cho bạn, có tình yêu thương dịu dàng và một trái tim luôn nhớ đến nụ cười của bạn giữa đêm an lành.',
    wishEn: 'May hearthlight warm your home and tender love stay close to your heart.',
    wishGift: 'Một chiếc ôm thật lâu bên ánh lửa hồng và những bữa tối sum vầy trọn vẹn yêu thương.',
    signature: 'Người Giữ Lò Sưởi',
  },
  {
    id: 'wish-emerald',
    theme: 'emerald',
    symbol: '✦',
    label: 'Thiệp Xanh Lục Bảo',
    coverTitle: 'Emerald Pine',
    coverSubtitle: 'Bình An & Hy Vọng',
    wishHeading: 'Bình An Trọn Vẹn',
    wishVi:
      'Khi kim đồng hồ quả lắc khẽ điểm nhịp nửa đêm Giáng Sinh, chúc cho mọi âu lo của năm cũ nhẹ nhàng tan đi như làn khói mỏng bay lên từ lò sưởi ấm. Trong căn phòng thoảng hương lá thông xanh và quế hồi, mong tâm hồn bạn tìm thấy một khoảng lặng thật bình yên, như chú mèo nhỏ cuộn tròn ngủ say trên tấm thảm đỏ ấm nồng. Mỗi tia than hồng âm ỉ suốt đêm nay đều mang theo một hạt mầm hy vọng lặng thầm dành riêng cho bạn. Chúc bạn bước qua năm mới với đôi mắt trong veo, trái tim vững vàng và những buổi sáng thức dậy thật nhẹ nhõm, an nhiên.',
    wishEn: 'Peaceful nights by the fire, gentle mornings, and evergreen horizons ahead.',
    wishGift: 'Sự bình tâm trước mọi đổi thay và những khởi đầu xanh tươi đầy hy vọng.',
    signature: 'Người Giữ Lò Sưởi',
  },
  {
    id: 'wish-champagne-gold',
    theme: 'champagne-gold',
    symbol: '★',
    label: 'Thiệp Vàng Champagne',
    coverTitle: 'Champagne Gold',
    coverSubtitle: 'Rực Rỡ & Thành Công',
    wishHeading: 'Tỏa Sáng Rực Rỡ',
    wishVi:
      'Ánh đèn trên gác lò sưởi đang nhấp nháy rực rỡ, phản chiếu lấp lánh trên quả cầu tuyết và hai ngọn nến vàng đang cháy dịu êm. Ngọn lửa ấm trong lò không chỉ sưởi ấm căn phòng gỗ đêm nay, mà còn như lời nhắc về ngọn lửa nhiệt huyết âm ỉ bên trong chính con người bạn. Suốt một năm vừa qua bạn đã nỗ lực rất nhiều rồi. Đêm Noel này, chúc mọi dự định ấp ủ của bạn đều kết trái ngọt, từng bước đi phía trước đều được thắp sáng bởi ánh vàng may mắn và niềm vui trọn vẹn, để mỗi ngày bạn sống đều rạng rỡ như một khúc ca Giáng Sinh ấm áp.',
    wishEn: 'May every quiet dream kindle into golden light in the year ahead.',
    wishGift: 'Nguồn cảm hứng bất tận và những thành công rực rỡ gõ cửa đúng lúc bạn cần.',
    signature: 'Người Giữ Lò Sưởi',
  },
  {
    id: 'wish-snow-pine',
    theme: 'snow-pine',
    symbol: '❄',
    label: 'Thiệp Tuyết & Lá Thông',
    coverTitle: 'Winter Frost',
    coverSubtitle: 'Kỳ Diệu & Tri Ân',
    wishHeading: 'Điều Kỳ Diệu Nhỏ',
    wishVi:
      'Cảm ơn bạn vì đã ghé qua căn phòng ấm bên lò sưởi vào đêm Giáng Sinh đặc biệt này. Giữa thế giới rộng lớn ngoài khung kính trăng soi, cuộc gặp gỡ nào cũng là một phép màu nhỏ bé mà mùa đông khẽ gửi tặng chúng ta. Chúc cho chiếc tất len màu xanh băng này mang lại cho bạn những bất ngờ ngọt ngào, những cuộc trò chuyện chân thành đến quên giờ và những người thân yêu luôn sẵn lòng lắng nghe bạn. Dù bạn đang đón Giáng Sinh ở phương trời nào, mong ánh sáng hổ phách từ lò sưởi nhỏ vẫn tìm thấy bạn và giữ cho mùa lễ hội của bạn thật nhiệm màu.',
    wishEn: 'May winter snowfall bring quiet wonder, gratitude, and unforgettable warmth.',
    wishGift: 'Một điều kỳ diệu bất ngờ và những người bạn tri kỷ luôn đồng hành suốt bốn mùa.',
    signature: 'Người Giữ Lò Sưởi',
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

const BASE_PREFIX = (import.meta.env.BASE_URL ?? '/').replace(/\/?$/, '/');

export const MUSIC_TRACKS: MusicTrackData[] = [
  {
    id: 'jingle-bells',
    title: 'Jingle Bells',
    composer: 'James Lord Pierpont',
    tempoBpm: 126,
    audioUrl: `${BASE_PREFIX}audio/JingleBells.mp3`,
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
