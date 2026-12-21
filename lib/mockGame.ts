export type RoomStatus = "WAITING" | "PLAYING" | "FINISHED";

export type TileType =
  | "GO"
  | "PROPERTY"
  | "CHANCE"
  | "CHEST"
  | "TAX"
  | "RAILROAD"
  | "UTILITY"
  | "JAIL"
  | "FREE_PARKING"
  | "GO_TO_JAIL";

export type PropertyGroup =
  | "brown"
  | "sky"
  | "pink"
  | "orange"
  | "red"
  | "yellow"
  | "green"
  | "indigo";

export type PlayerAvatarId = "cat" | "bear" | "fox" | "rabbit" | "frog";

export type LandmarkId =
  | "lantern"
  | "beach"
  | "pine"
  | "bridge"
  | "pagoda"
  | "boat"
  | "bay"
  | "mountain"
  | "market"
  | "skyline"
  | "turtle-tower"
  | "tower"
  | "monument";

export interface BoardTile {
  id: number;
  name: string;
  shortName: string;
  type: TileType;
  group?: PropertyGroup;
  landmark?: LandmarkId;
  price?: number;
  houseCost?: number;
  rents?: number[]; // [base, 1 house, 2 houses, 3 houses, 4 houses, hotel]
  ownerId?: string;
  houses?: number; // 0..4 houses, 5 = hotel
  taxAmount?: number;
}

export interface Player {
  id: string;
  name: string;
  money: number;
  position: number;
  color: string;
  colorName: string;
  avatar: PlayerAvatarId;
  inJail: boolean;
  jailTurns?: number;
  isBankrupt: boolean;
  hasLeft?: boolean;
}

export interface TurnNotice {
  text: string;
  tone: "emerald" | "amber" | "rose";
}

export interface GameLog {
  id: string;
  time: string;
  actorName: string;
  actorColor: string;
  message: string;
  tone: "normal" | "money" | "card" | "alert";
}

export interface GameState {
  roomCode: string;
  hostId: string;
  board: BoardTile[];
  players: Player[];
  currentTurnIndex: number;
  status: RoomStatus;
  logs: GameLog[];
  dice: [number, number];
  turnDeadlineAt?: number;
  turnNotice?: TurnNotice | null;
}

export interface CardModalData {
  kind: "CHANCE" | "CHEST";
  title: string;
  description: string;
  effectLabel: string;
  amountDelta?: number;
}

export const PAWN_COLORS = [
  { id: "coral", name: "Đỏ San Hô", mascotName: "Mèo Tài Lộc", avatar: "cat" as PlayerAvatarId, hex: "#E11D48", soft: "#FFE4E6" },
  { id: "ocean", name: "Xanh Đại Dương", mascotName: "Gấu Biển", avatar: "bear" as PlayerAvatarId, hex: "#0284C7", soft: "#E0F2FE" },
  { id: "amber", name: "Vàng Hổ Phách", mascotName: "Cáo Vàng", avatar: "fox" as PlayerAvatarId, hex: "#D97706", soft: "#FEF3C7" },
  { id: "violet", name: "Tím Thạch Anh", mascotName: "Thỏ Ngọc", avatar: "rabbit" as PlayerAvatarId, hex: "#7C3AED", soft: "#EDE9FE" },
  { id: "emerald", name: "Lục Ngọc Bảo", mascotName: "Ếch Xanh", avatar: "frog" as PlayerAvatarId, hex: "#059669", soft: "#D1FAE5" },
] as const;

export const PROPERTY_GROUP_COLORS: Record<
  PropertyGroup,
  { bar: string; badgeBg: string; badgeText: string; label: string }
> = {
  brown: { bar: "#92400E", badgeBg: "#FEF3C7", badgeText: "#78350F", label: "Khu Nâu" },
  sky: { bar: "#0284C7", badgeBg: "#E0F2FE", badgeText: "#075985", label: "Khu Xanh Trời" },
  pink: { bar: "#DB2777", badgeBg: "#FCE7F3", badgeText: "#9D174D", label: "Khu Hồng" },
  orange: { bar: "#EA580C", badgeBg: "#FFEDD5", badgeText: "#9A3412", label: "Khu Cam" },
  red: { bar: "#DC2626", badgeBg: "#FEE2E2", badgeText: "#991B1B", label: "Khu Đỏ" },
  yellow: { bar: "#CA8A04", badgeBg: "#FEF9C3", badgeText: "#854D0E", label: "Khu Vàng" },
  green: { bar: "#16A34A", badgeBg: "#DCFCE7", badgeText: "#166534", label: "Khu Xanh Lá" },
  indigo: { bar: "#4338CA", badgeBg: "#E0E7FF", badgeText: "#312E81", label: "Khu Hoàng Gia" },
};

export const MOCK_PLAYERS: Player[] = [
  {
    id: "p-1",
    name: "Minh Anh",
    money: 1650,
    position: 24,
    color: "#E11D48",
    colorName: "Đỏ San Hô",
    avatar: "cat",
    inJail: false,
    isBankrupt: false,
  },
  {
    id: "p-2",
    name: "Quốc Bảo",
    money: 2180,
    position: 14,
    color: "#0284C7",
    colorName: "Xanh Đại Dương",
    avatar: "bear",
    inJail: false,
    isBankrupt: false,
  },
  {
    id: "p-3",
    name: "Thảo Nhi",
    money: 940,
    position: 10,
    color: "#D97706",
    colorName: "Vàng Hổ Phách",
    avatar: "fox",
    inJail: true,
    isBankrupt: false,
  },
  {
    id: "p-4",
    name: "Hải Đăng",
    money: 1320,
    position: 37,
    color: "#7C3AED",
    colorName: "Tím Thạch Anh",
    avatar: "rabbit",
    inJail: false,
    isBankrupt: false,
  },
  {
    id: "p-5",
    name: "Khánh Linh",
    money: 0,
    position: 6,
    color: "#059669",
    colorName: "Lục Ngọc Bảo",
    avatar: "frog",
    inJail: false,
    isBankrupt: true,
  },
];

export const MOCK_BOARD: BoardTile[] = [
  // Bottom row: 0 (bottom-right) -> 10 (bottom-left)
  { id: 0, name: "Khởi Hành", shortName: "KHỞI HÀNH", type: "GO" },
  {
    id: 1,
    name: "Phố Cổ Hội An",
    shortName: "Hội An",
    type: "PROPERTY",
    group: "brown",
    landmark: "lantern",
    price: 60,
    houseCost: 50,
    rents: [2, 10, 30, 90, 160, 250],
    ownerId: "p-2",
    houses: 2,
  },
  { id: 2, name: "Khí Vận", shortName: "Khí Vận", type: "CHEST" },
  {
    id: 3,
    name: "Bãi Sau Vũng Tàu",
    shortName: "Vũng Tàu",
    type: "PROPERTY",
    group: "brown",
    landmark: "beach",
    price: 60,
    houseCost: 50,
    rents: [4, 20, 60, 180, 320, 450],
    ownerId: "p-2",
    houses: 1,
  },
  { id: 4, name: "Thuế Thu Nhập", shortName: "Thuế 200$", type: "TAX", taxAmount: 200 },
  { id: 5, name: "Ga Hà Nội", shortName: "Ga HN", type: "RAILROAD", price: 200, ownerId: "p-1" },
  {
    id: 6,
    name: "Đồi Chè Đà Lạt",
    shortName: "Đà Lạt",
    type: "PROPERTY",
    group: "sky",
    landmark: "pine",
    price: 100,
    houseCost: 50,
    rents: [6, 30, 90, 270, 400, 550],
  },
  { id: 7, name: "Cơ Hội", shortName: "Cơ Hội", type: "CHANCE" },
  {
    id: 8,
    name: "Vịnh Nha Trang",
    shortName: "Nha Trang",
    type: "PROPERTY",
    group: "sky",
    landmark: "beach",
    price: 100,
    houseCost: 50,
    rents: [6, 30, 90, 270, 400, 550],
    ownerId: "p-3",
    houses: 0,
  },
  {
    id: 9,
    name: "Đảo Phú Quốc",
    shortName: "Phú Quốc",
    type: "PROPERTY",
    group: "sky",
    landmark: "beach",
    price: 120,
    houseCost: 50,
    rents: [8, 40, 100, 300, 450, 600],
    ownerId: "p-3",
    houses: 1,
  },
  { id: 10, name: "Thăm Tù / Trong Tù", shortName: "NHÀ TÙ", type: "JAIL" },

  // Left column: 11 (bottom-left + 1) -> 19 (top-left - 1)
  {
    id: 11,
    name: "Cầu Rồng Đà Nẵng",
    shortName: "Đà Nẵng",
    type: "PROPERTY",
    group: "pink",
    landmark: "bridge",
    price: 140,
    houseCost: 100,
    rents: [10, 50, 150, 450, 625, 750],
    ownerId: "p-1",
    houses: 0,
  },
  { id: 12, name: "Nhà Máy Điện", shortName: "Điện Lực", type: "UTILITY", price: 150, ownerId: "p-4" },
  {
    id: 13,
    name: "Kinh Thành Huế",
    shortName: "Cố Đô Huế",
    type: "PROPERTY",
    group: "pink",
    landmark: "pagoda",
    price: 140,
    houseCost: 100,
    rents: [10, 50, 150, 450, 625, 750],
    ownerId: "p-1",
    houses: 2,
  },
  {
    id: 14,
    name: "Bến Ninh Kiều",
    shortName: "Cần Thơ",
    type: "PROPERTY",
    group: "pink",
    landmark: "boat",
    price: 160,
    houseCost: 100,
    rents: [12, 60, 180, 500, 700, 900],
    ownerId: "p-2",
    houses: 0,
  },
  { id: 15, name: "Ga Sài Gòn", shortName: "Ga SG", type: "RAILROAD", price: 200, ownerId: "p-2" },
  {
    id: 16,
    name: "Vịnh Hạ Long",
    shortName: "Hạ Long",
    type: "PROPERTY",
    group: "orange",
    landmark: "bay",
    price: 180,
    houseCost: 100,
    rents: [14, 70, 200, 550, 750, 950],
    ownerId: "p-4",
    houses: 1,
  },
  { id: 17, name: "Khí Vận", shortName: "Khí Vận", type: "CHEST" },
  {
    id: 18,
    name: "Đỉnh Fansipan",
    shortName: "Sa Pa",
    type: "PROPERTY",
    group: "orange",
    landmark: "mountain",
    price: 180,
    houseCost: 100,
    rents: [14, 70, 200, 550, 750, 950],
    ownerId: "p-4",
    houses: 2,
  },
  {
    id: 19,
    name: "Tràng An Ninh Bình",
    shortName: "Ninh Bình",
    type: "PROPERTY",
    group: "orange",
    landmark: "bay",
    price: 200,
    houseCost: 100,
    rents: [16, 80, 220, 600, 800, 1000],
  },

  // Top row: 20 (top-left) -> 30 (top-right)
  { id: 20, name: "Bãi Đỗ Xe Miễn Phí", shortName: "ĐỖ XE", type: "FREE_PARKING" },
  {
    id: 21,
    name: "Chợ Bến Thành",
    shortName: "Bến Thành",
    type: "PROPERTY",
    group: "red",
    landmark: "market",
    price: 220,
    houseCost: 150,
    rents: [18, 90, 250, 700, 875, 1050],
    ownerId: "p-1",
    houses: 3,
  },
  { id: 22, name: "Cơ Hội", shortName: "Cơ Hội", type: "CHANCE" },
  {
    id: 23,
    name: "Phố Đi Bộ Nguyễn Huệ",
    shortName: "Nguyễn Huệ",
    type: "PROPERTY",
    group: "red",
    landmark: "skyline",
    price: 220,
    houseCost: 150,
    rents: [18, 90, 250, 700, 875, 1050],
    ownerId: "p-1",
    houses: 2,
  },
  {
    id: 24,
    name: "Khu Đô Thị Thủ Thiêm",
    shortName: "Thủ Thiêm",
    type: "PROPERTY",
    group: "red",
    landmark: "bridge",
    price: 240,
    houseCost: 150,
    rents: [20, 100, 300, 750, 925, 1100],
  },
  { id: 25, name: "Ga Đà Nẵng", shortName: "Ga ĐN", type: "RAILROAD", price: 200, ownerId: "p-3" },
  {
    id: 26,
    name: "Hồ Tây Hà Nội",
    shortName: "Hồ Tây",
    type: "PROPERTY",
    group: "yellow",
    landmark: "pagoda",
    price: 260,
    houseCost: 150,
    rents: [22, 110, 330, 800, 975, 1150],
    ownerId: "p-2",
    houses: 0,
  },
  {
    id: 27,
    name: "Phố Tràng Tiền",
    shortName: "Tràng Tiền",
    type: "PROPERTY",
    group: "yellow",
    landmark: "market",
    price: 260,
    houseCost: 150,
    rents: [22, 110, 330, 800, 975, 1150],
  },
  { id: 28, name: "Nhà Máy Nước", shortName: "Cấp Nước", type: "UTILITY", price: 150 },
  {
    id: 29,
    name: "Hồ Hoàn Kiếm",
    shortName: "Hoàn Kiếm",
    type: "PROPERTY",
    group: "yellow",
    landmark: "turtle-tower",
    price: 280,
    houseCost: 150,
    rents: [24, 120, 360, 850, 1025, 1200],
    ownerId: "p-2",
    houses: 5, // Hotel!
  },
  { id: 30, name: "Vào Tù Ngay", shortName: "VÀO TÙ", type: "GO_TO_JAIL" },

  // Right column: 31 (top-right + 1) -> 39 (bottom-right - 1)
  {
    id: 31,
    name: "Khu Thảo Điền",
    shortName: "Thảo Điền",
    type: "PROPERTY",
    group: "green",
    landmark: "skyline",
    price: 300,
    houseCost: 200,
    rents: [26, 130, 390, 900, 1100, 1275],
    ownerId: "p-4",
    houses: 0,
  },
  {
    id: 32,
    name: "Phú Mỹ Hưng",
    shortName: "Phú Mỹ Hưng",
    type: "PROPERTY",
    group: "green",
    landmark: "skyline",
    price: 300,
    houseCost: 200,
    rents: [26, 130, 390, 900, 1100, 1275],
  },
  { id: 33, name: "Khí Vận", shortName: "Khí Vận", type: "CHEST" },
  {
    id: 34,
    name: "Landmark 81",
    shortName: "Landmark",
    type: "PROPERTY",
    group: "green",
    landmark: "tower",
    price: 320,
    houseCost: 200,
    rents: [28, 150, 450, 1000, 1200, 1400],
    ownerId: "p-2",
    houses: 1,
  },
  { id: 35, name: "Ga Hải Phòng", shortName: "Ga HP", type: "RAILROAD", price: 200 },
  { id: 36, name: "Cơ Hội", shortName: "Cơ Hội", type: "CHANCE" },
  {
    id: 37,
    name: "Phố Đồng Khởi",
    shortName: "Đồng Khởi",
    type: "PROPERTY",
    group: "indigo",
    landmark: "skyline",
    price: 350,
    houseCost: 200,
    rents: [35, 175, 500, 1100, 1300, 1500],
    ownerId: "p-4",
    houses: 4,
  },
  { id: 38, name: "Thuế Xa Xỉ", shortName: "Thuế 100$", type: "TAX", taxAmount: 100 },
  {
    id: 39,
    name: "Quảng Trường Ba Đình",
    shortName: "Ba Đình",
    type: "PROPERTY",
    group: "indigo",
    landmark: "monument",
    price: 400,
    houseCost: 200,
    rents: [50, 200, 600, 1400, 1700, 2000],
  },
];

export const MOCK_LOGS: GameLog[] = [
  {
    id: "l-6",
    time: "17:08",
    actorName: "Minh Anh",
    actorColor: "#E11D48",
    message: "tung được 5 + 3 = 8, tiến đến Khu Đô Thị Thủ Thiêm.",
    tone: "normal",
  },
  {
    id: "l-5",
    time: "17:07",
    actorName: "Quốc Bảo",
    actorColor: "#0284C7",
    message: "xây thành công Khách sạn tại Hồ Hoàn Kiếm (-$150).",
    tone: "money",
  },
  {
    id: "l-4",
    time: "17:06",
    actorName: "Thảo Nhi",
    actorColor: "#D97706",
    message: "rút thẻ Cơ Hội: Bị đưa thẳng vào Nhà tù!",
    tone: "alert",
  },
  {
    id: "l-3",
    time: "17:05",
    actorName: "Hải Đăng",
    actorColor: "#7C3AED",
    message: "rút thẻ Khí Vận: Trúng giải thiết kế đô thị (+$200).",
    tone: "card",
  },
  {
    id: "l-2",
    time: "17:03",
    actorName: "Khánh Linh",
    actorColor: "#059669",
    message: "không đủ tiền trả tiền thuê tại Phố Đồng Khởi và bị phá sản.",
    tone: "alert",
  },
  {
    id: "l-1",
    time: "17:01",
    actorName: "Minh Anh",
    actorColor: "#E11D48",
    message: "đi qua ô Khởi Hành, nhận lương +$200.",
    tone: "money",
  },
];

export const INITIAL_GAME_STATE: GameState = {
  roomCode: "TYPHU-88",
  hostId: "p-1",
  board: MOCK_BOARD,
  players: MOCK_PLAYERS,
  currentTurnIndex: 0,
  status: "PLAYING",
  logs: MOCK_LOGS,
  dice: [5, 3],
};

export const MOCK_CHANCE_CARD: CardModalData = {
  kind: "CHANCE",
  title: "Đầu Tư Bất Động Sản Đúng Thời Điểm!",
  description:
    "Tuyến metro mới đi qua khu vực bạn đang nắm giữ cổ phần. Ngân hàng chi trả cổ tức nóng và bạn được thưởng thêm tiền mặt.",
  effectLabel: "Nhận ngay +$150 từ Ngân hàng",
  amountDelta: 150,
};

export const MOCK_CHEST_CARD: CardModalData = {
  kind: "CHEST",
  title: "Quỹ Khí Vận — Đóng Phí Bảo Trì Đô Thị",
  description:
    "Thành phố triển khai nâng cấp vỉa hè xanh và hệ thống chiếu sáng thông minh. Chủ đất đóng góp một khoản phí nhỏ cho mỗi khu phố.",
  effectLabel: "Thanh toán -$100 vào Quỹ thành phố",
  amountDelta: -100,
};

export const CHANCE_DECK: CardModalData[] = [
  MOCK_CHANCE_CARD,
  {
    kind: "CHANCE",
    title: "Cơ Hội Vàng — Trúng Thầu Dự Án Ven Sông",
    description:
      "Dự án khu đô thị xanh của bạn được phê duyệt nhanh hơn kế hoạch, mang lại khoản thưởng đột xuất.",
    effectLabel: "Nhận ngay +$200 từ Ngân hàng",
    amountDelta: 200,
  },
  {
    kind: "CHANCE",
    title: "Phí Cải Tạo Hạ Tầng Giao Thông",
    description:
      "Thành phố thu phí mở rộng tuyến đường quanh khu đất của bạn để tăng lưu lượng du khách.",
    effectLabel: "Thanh toán -$80 vào Ngân hàng",
    amountDelta: -80,
  },
  {
    kind: "CHANCE",
    title: "Hoàn Thuế Khuyến Khích Đầu Tư",
    description:
      "Bạn nhận được khoản hoàn thuế doanh nghiệp nhờ đóng góp tích cực cho kinh tế địa phương.",
    effectLabel: "Nhận ngay +$100 từ Ngân hàng",
    amountDelta: 100,
  },
];

export const CHEST_DECK: CardModalData[] = [
  MOCK_CHEST_CARD,
  {
    kind: "CHEST",
    title: "Khí Vận — Giải Thưởng Thiết Kế Đô Thị",
    description:
      "Khu phố của bạn đạt giải nhất cuộc thi Kiến trúc Xanh toàn quốc và nhận tiền thưởng từ ban tổ chức.",
    effectLabel: "Nhận ngay +$150 từ Quỹ thành phố",
    amountDelta: 150,
  },
  {
    kind: "CHEST",
    title: "Khí Vận — Nhận Cổ Tức Du Lịch Mùa Lễ",
    description:
      "Lượng khách du lịch tăng đột biến giúp doanh thu dịch vụ trong tháng vượt chỉ tiêu.",
    effectLabel: "Nhận ngay +$120 từ Ngân hàng",
    amountDelta: 120,
  },
  {
    kind: "CHEST",
    title: "Khí Vận — Đóng Quỹ An Sinh Cộng Đồng",
    description:
      "Bạn đóng góp một khoản nhỏ vào quỹ công viên cây xanh và thư viện cộng đồng.",
    effectLabel: "Thanh toán -$50 vào Quỹ thành phố",
    amountDelta: -50,
  },
];

export const TURN_DURATION_SECONDS = 20;

export function nextTurnDeadline(now = Date.now()): number {
  return now + TURN_DURATION_SECONDS * 1000;
}

export function getRemainingTurnSeconds(
  deadlineAt: number | undefined,
  now?: number,
): number {
  if (!deadlineAt) return TURN_DURATION_SECONDS;
  const diff = Math.ceil((deadlineAt - (now ?? Date.now())) / 1000);
  return Math.max(0, Math.min(TURN_DURATION_SECONDS, diff));
}

/** Fisher-Yates shuffle returning a new shuffled copy of `items`. */
export function shuffleDeck<T>(items: ReadonlyArray<T>): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export type TileSide = "corner" | "bottom" | "left" | "top" | "right";

/**
 * Maps Monopoly tile index (0..39) to 1-based CSS Grid coordinates on an 11x11 grid.
 * Tile 0 (GO) starts at bottom-right (row 11, col 11) and moves clockwise.
 */
export function getTileGridPosition(index: number): {
  row: number;
  col: number;
  side: TileSide;
} {
  if (index < 0 || index > 39) {
    throw new RangeError(`Tile index out of bounds: ${index}`);
  }
  if (index === 0) return { row: 11, col: 11, side: "corner" };
  if (index < 10) return { row: 11, col: 11 - index, side: "bottom" };
  if (index === 10) return { row: 11, col: 1, side: "corner" };
  if (index < 20) return { row: 11 - (index - 10), col: 1, side: "left" };
  if (index === 20) return { row: 1, col: 1, side: "corner" };
  if (index < 30) return { row: 1, col: 1 + (index - 20), side: "top" };
  if (index === 30) return { row: 1, col: 11, side: "corner" };
  return { row: 1 + (index - 30), col: 11, side: "right" };
}

export const GO_SALARY = 200;

export function formatMoney(amount: number): string {
  return `$${amount.toLocaleString("en-US")}`;
}

/** Returns each tile index visited clockwise after `steps` moves from `start`. */
export function buildStepPath(
  start: number,
  steps: number,
  boardSize = 40,
): number[] {
  if (steps <= 0 || boardSize <= 0) return [];
  const path: number[] = [];
  for (let i = 1; i <= steps; i++) {
    path.push((start + i) % boardSize);
  }
  return path;
}

/** Computes path, final tile, and whether the player passed/landed on GO (tile 0). */
export function resolveMove(
  start: number,
  steps: number,
  boardSize = 40,
): {
  path: number[];
  finalPos: number;
  passedGo: boolean;
  salaryEarned: number;
} {
  const path = buildStepPath(start, steps, boardSize);
  const finalPos = path[path.length - 1] ?? start;
  const passedGo = steps > 0 && start + steps >= boardSize;
  return {
    path,
    finalPos,
    passedGo,
    salaryEarned: passedGo ? GO_SALARY : 0,
  };
}

/** Finds the next non-bankrupt player's index after `currentIndex`. */
export function getNextTurnIndex(
  players: ReadonlyArray<Pick<Player, "isBankrupt">>,
  currentIndex: number,
): number {
  if (players.length === 0) return 0;
  for (let offset = 1; offset <= players.length; offset++) {
    const candidate = (currentIndex + offset) % players.length;
    if (!players[candidate].isBankrupt) return candidate;
  }
  return currentIndex;
}

export const MONOPOLY_RENT_MULTIPLIER = 1.5;
export const TAKEOVER_PRICE_MULTIPLIER = 1.5;
export const SYSTEM_SELL_RATE = 0.7;
export const PLAYER_SELL_RATE = 0.85;
export const JAIL_TILE_ID = 10;
export const MAX_JAIL_TURNS = 3;
export const STARTING_MONEY = 1500;

export function isDoubleDice(d1: number, d2: number): boolean {
  return d1 === d2;
}

/** Tracks failed jail rolls; after the 3rd failed turn, releases the player for their 4th turn. */
export function resolveFailedJailRoll(currentJailTurns = 0): {
  jailTurns: number;
  releasedForNextTurn: boolean;
} {
  const nextCount = currentJailTurns + 1;
  if (nextCount >= MAX_JAIL_TURNS) {
    return { jailTurns: 0, releasedForNextTurn: true };
  }
  return { jailTurns: nextCount, releasedForNextTurn: false };
}

/** Extra turn granted on any matching pair (d1 === d2) or a 1-and-6 pair. */
export function hasExtraTurn(d1: number, d2: number): boolean {
  return d1 === d2 || (d1 === 1 && d2 === 6) || (d1 === 6 && d2 === 1);
}

export function rollDicePair(): [number, number] {
  const d1 = Math.floor(Math.random() * 6) + 1;
  const d2 = Math.floor(Math.random() * 6) + 1;
  return [d1, d2];
}

export function calculateSystemSellPrice(tile: BoardTile): number {
  const invested = (tile.price ?? 0) + (tile.houses ?? 0) * (tile.houseCost ?? 0);
  return Math.round(invested * SYSTEM_SELL_RATE);
}

export function calculatePlayerSellPrice(tile: BoardTile): number {
  const invested = (tile.price ?? 0) + (tile.houses ?? 0) * (tile.houseCost ?? 0);
  return Math.round(invested * PLAYER_SELL_RATE);
}

/** Returns the sole surviving player when everyone else is bankrupt. */
export function getActiveWinner(
  players: ReadonlyArray<Player>,
): Player | null {
  const active = players.filter((p) => !p.isBankrupt);
  return active.length === 1 ? active[0] : null;
}

export const MAX_PLAYERS = 5;
export const MIN_PLAYERS_TO_START = 2;

const ROOM_CODE_CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

export function generateRoomCode(length = 6): string {
  let out = "";
  for (let i = 0; i < length; i++) {
    out += ROOM_CODE_CHARS[Math.floor(Math.random() * ROOM_CODE_CHARS.length)];
  }
  return out;
}

export function normalizeRoomCode(raw: string): string {
  return raw.trim().toUpperCase().replace(/[^A-Z0-9-]/g, "");
}

export function createEmptyBoard(): BoardTile[] {
  return MOCK_BOARD.map((tile) => ({
    ...tile,
    ownerId: undefined,
    houses: tile.type === "PROPERTY" ? 0 : undefined,
  }));
}

export interface RoomPlayerProfile {
  id: string;
  name: string;
  color: string;
  colorName: string;
  avatar: PlayerAvatarId;
}

/** Creates a brand-new WAITING room containing only the host player (1/5). */
export function createWaitingRoomState(
  roomCode: string,
  host: RoomPlayerProfile,
): GameState {
  return {
    roomCode: normalizeRoomCode(roomCode),
    hostId: host.id,
    board: createEmptyBoard(),
    players: [
      {
        ...host,
        money: STARTING_MONEY,
        position: 0,
        inJail: false,
        jailTurns: 0,
        isBankrupt: false,
      },
    ],
    currentTurnIndex: 0,
    status: "WAITING",
    dice: [1, 1],
    logs: [
      {
        id: `create-${Date.now()}`,
        time: "Vừa xong",
        actorName: host.name,
        actorColor: host.color,
        message: `đã tạo phòng #${normalizeRoomCode(roomCode)}.`,
        tone: "normal",
      },
    ],
  };
}

export type JoinRoomResult =
  | { ok: true; state: GameState }
  | { ok: false; reason: "NOT_WAITING" | "FULL" | "COLOR_TAKEN" | "INVALID_NAME" };

/** Adds a new player or updates an existing player's name/color in a WAITING room. */
export function joinOrUpdateWaitingRoom(
  state: GameState,
  profile: RoomPlayerProfile,
): JoinRoomResult {
  const cleanName = profile.name.trim().slice(0, 20);
  if (cleanName.length < 2) {
    return { ok: false, reason: "INVALID_NAME" };
  }
  if (state.status !== "WAITING") {
    return { ok: false, reason: "NOT_WAITING" };
  }

  const colorTakenByOther = state.players.some(
    (p) => p.id !== profile.id && p.color === profile.color,
  );
  if (colorTakenByOther) {
    return { ok: false, reason: "COLOR_TAKEN" };
  }

  const existingIdx = state.players.findIndex((p) => p.id === profile.id);
  if (existingIdx !== -1) {
    return {
      ok: true,
      state: {
        ...state,
        players: state.players.map((p, i) =>
          i === existingIdx
            ? {
                ...p,
                name: cleanName,
                color: profile.color,
                colorName: profile.colorName,
                avatar: profile.avatar,
              }
            : p,
        ),
      },
    };
  }

  if (state.players.length >= MAX_PLAYERS) {
    return { ok: false, reason: "FULL" };
  }

  return {
    ok: true,
    state: {
      ...state,
      players: [
        ...state.players,
        {
          id: profile.id,
          name: cleanName,
          color: profile.color,
          colorName: profile.colorName,
          avatar: profile.avatar,
          money: STARTING_MONEY,
          position: 0,
          inJail: false,
          jailTurns: 0,
          isBankrupt: false,
        },
      ],
      logs: [
        {
          id: `join-${Date.now()}`,
          time: "Vừa xong",
          actorName: cleanName,
          actorColor: profile.color,
          message: "đã vào phòng chờ.",
          tone: "normal",
        },
        ...state.logs.slice(0, 19),
      ],
    },
  };
}

/** Removes a player from a WAITING room and promotes a new host if the host left. */
export function leaveWaitingRoom(
  state: GameState,
  playerId: string,
): GameState {
  if (state.status !== "WAITING") return state;
  const remaining = state.players.filter((p) => p.id !== playerId);
  const nextHostId =
    state.hostId === playerId ? (remaining[0]?.id ?? state.hostId) : state.hostId;
  return {
    ...state,
    hostId: nextHostId,
    players: remaining,
  };
}

/** Transitions a WAITING room to PLAYING (host only, requires 2..5 players). */
export function startWaitingRoom(
  state: GameState,
  requesterId: string,
):
  | { ok: true; state: GameState }
  | { ok: false; reason: "NOT_HOST" | "NOT_WAITING" | "NOT_ENOUGH_PLAYERS" } {
  if (state.status !== "WAITING") {
    return { ok: false, reason: "NOT_WAITING" };
  }
  if (state.hostId !== requesterId) {
    return { ok: false, reason: "NOT_HOST" };
  }
  if (state.players.length < MIN_PLAYERS_TO_START) {
    return { ok: false, reason: "NOT_ENOUGH_PLAYERS" };
  }
  return {
    ok: true,
    state: createFreshGameState(state),
  };
}

/**
 * Removes a member from an active (PLAYING/FINISHED) room.
 * If other active players remain, all owned tiles are sold back to the system.
 */
export function leaveActiveGame(
  state: GameState,
  playerId: string,
  now = Date.now(),
): GameState {
  if (state.status === "WAITING") {
    return leaveWaitingRoom(state, playerId);
  }
  const leavingIdx = state.players.findIndex((p) => p.id === playerId);
  if (leavingIdx === -1) return state;
  const leavingPlayer = state.players[leavingIdx];
  if (leavingPlayer.hasLeft) return state;

  const otherActive = state.players.filter(
    (p) => p.id !== playerId && !p.isBankrupt,
  );
  const ownedTiles = state.board.filter((t) => t.ownerId === playerId);
  const shouldSellToSystem = otherActive.length > 0 && ownedTiles.length > 0;
  const totalSoldValue = shouldSellToSystem
    ? ownedTiles.reduce((sum, t) => sum + calculateSystemSellPrice(t), 0)
    : 0;

  const updatedBoard = shouldSellToSystem
    ? state.board.map((t) =>
        t.ownerId === playerId
          ? {
              ...t,
              ownerId: undefined,
              houses: t.type === "PROPERTY" ? 0 : undefined,
            }
          : t,
      )
    : state.board;

  const updatedPlayers = state.players.map((p, idx) =>
    idx === leavingIdx
      ? {
          ...p,
          money: 0,
          inJail: false,
          jailTurns: 0,
          isBankrupt: true,
          hasLeft: true,
        }
      : p,
  );

  const nextHostId =
    state.hostId === playerId
      ? (otherActive[0]?.id ??
        updatedPlayers.find((p) => !p.hasLeft)?.id ??
        state.hostId)
      : state.hostId;

  const soleWinner = getActiveWinner(updatedPlayers);
  const wasLeaversTurn = state.currentTurnIndex === leavingIdx;
  const nextStatus: RoomStatus =
    soleWinner || otherActive.length === 0 ? "FINISHED" : state.status;
  const nextTurnIndex = soleWinner
    ? updatedPlayers.findIndex((p) => p.id === soleWinner.id)
    : wasLeaversTurn && otherActive.length > 0
      ? getNextTurnIndex(updatedPlayers, leavingIdx)
      : state.currentTurnIndex;
  const nextDeadline =
    nextStatus === "FINISHED"
      ? undefined
      : wasLeaversTurn
        ? nextTurnDeadline(now)
        : state.turnDeadlineAt;

  const sellNote = shouldSellToSystem
    ? ` — tự động bán ${ownedTiles.length} tài sản (${formatMoney(totalSoldValue)}) về hệ thống.`
    : ".";
  const noticeText = shouldSellToSystem
    ? `${leavingPlayer.name} đã rời phòng — trả ${ownedTiles.length} tài sản về hệ thống!`
    : `${leavingPlayer.name} đã rời phòng!`;

  return {
    ...state,
    hostId: nextHostId,
    board: updatedBoard,
    players: updatedPlayers,
    status: nextStatus,
    currentTurnIndex: nextTurnIndex,
    turnDeadlineAt: nextDeadline,
    turnNotice: { text: noticeText, tone: "amber" },
    logs: [
      {
        id: `leave-${now}`,
        time: "Vừa xong",
        actorName: leavingPlayer.name,
        actorColor: leavingPlayer.color,
        message: `đã rời phòng chơi${sellNote}`,
        tone: "alert",
      },
      ...state.logs.slice(0, 19),
    ],
  };
}

/** Resets all players to GO with starting cash and clears all board ownership. */
export function createFreshGameState(
  prev: Pick<GameState, "roomCode" | "hostId" | "players">,
  now = Date.now(),
): GameState {
  const stayingPlayers = prev.players.filter((p) => !p.hasLeft);
  const roster = stayingPlayers.length > 0 ? stayingPlayers : prev.players;
  const host = roster.find((p) => p.id === prev.hostId) ?? roster[0];
  return {
    roomCode: prev.roomCode,
    hostId: host?.id ?? prev.hostId,
    board: createEmptyBoard(),
    players: roster.map((p) => ({
      ...p,
      money: STARTING_MONEY,
      position: 0,
      inJail: false,
      jailTurns: 0,
      isBankrupt: false,
      hasLeft: false,
    })),
    currentTurnIndex: 0,
    status: "PLAYING",
    dice: [1, 1],
    turnDeadlineAt: nextTurnDeadline(now),
    turnNotice: {
      text: "Bắt đầu ván mới — xào lại bài Cơ Hội & Khí Vận!",
      tone: "emerald",
    },
    logs: [
      {
        id: `reset-${now}`,
        time: "Vừa xong",
        actorName: host?.name ?? "Chủ phòng",
        actorColor: host?.color ?? "#059669",
        message: `đã đặt lại ván chơi mới (mỗi người khởi đầu ${formatMoney(STARTING_MONEY)} tại ô Khởi Hành).`,
        tone: "normal",
      },
    ],
  };
}

/** True when one owner holds every property tile in `tile.group` (2 or 3 tiles). */
export function hasFullColorSet(
  board: ReadonlyArray<BoardTile>,
  tile: BoardTile,
): boolean {
  if (tile.type !== "PROPERTY" || !tile.group || !tile.ownerId) return false;
  const groupTiles = board.filter(
    (t) => t.type === "PROPERTY" && t.group === tile.group,
  );
  return (
    groupTiles.length >= 2 &&
    groupTiles.every((t) => t.ownerId === tile.ownerId)
  );
}

/** Returns tile IDs that belong to any completed same-color property set. */
export function getMonopolyTileIds(board: ReadonlyArray<BoardTile>): Set<number> {
  const ids = new Set<number>();
  for (const tile of board) {
    if (hasFullColorSet(board, tile)) ids.add(tile.id);
  }
  return ids;
}

/** Computes rent for an owned tile (house level + x1.5 same-color set bonus). */
export function calculateTileRent(
  board: ReadonlyArray<BoardTile>,
  tile: BoardTile,
): { rent: number; baseRent: number; isMonopolySet: boolean } {
  if (!tile.ownerId) return { rent: 0, baseRent: 0, isMonopolySet: false };

  if (tile.type === "PROPERTY") {
    const level = Math.min(tile.houses ?? 0, 5);
    const baseRent = tile.rents?.[level] ?? 20;
    const isMonopolySet = hasFullColorSet(board, tile);
    const rent = isMonopolySet
      ? Math.round(baseRent * MONOPOLY_RENT_MULTIPLIER)
      : baseRent;
    return { rent, baseRent, isMonopolySet };
  }

  if (tile.type === "RAILROAD") {
    const count = board.filter(
      (t) => t.type === "RAILROAD" && t.ownerId === tile.ownerId,
    ).length;
    const baseRent = 25 * 2 ** Math.max(0, count - 1);
    return { rent: baseRent, baseRent, isMonopolySet: false };
  }

  if (tile.type === "UTILITY") {
    const count = board.filter(
      (t) => t.type === "UTILITY" && t.ownerId === tile.ownerId,
    ).length;
    const baseRent = count >= 2 ? 100 : 50;
    return { rent: baseRent, baseRent, isMonopolySet: false };
  }

  return { rent: 0, baseRent: 0, isMonopolySet: false };
}

/** Takeover buyout price = 1.5x total invested value (land + built houses). */
export function calculateTakeoverPrice(tile: BoardTile): number {
  const invested = (tile.price ?? 0) + (tile.houses ?? 0) * (tile.houseCost ?? 0);
  return Math.round(invested * TAKEOVER_PRICE_MULTIPLIER);
}

/**
 * Evaluates landing on another player's owned tile:
 * - Case 1: Owner standing on the same tile -> free (no rent, no takeover).
 * - Case 2: Owner absent -> charge rent; takeover allowed only for PROPERTY with < 5 houses (not Hotel, not Railroad/Utility).
 */
export function evaluateOwnedTileLanding(
  board: ReadonlyArray<BoardTile>,
  tile: BoardTile,
  visitorId: string,
  owner: Pick<Player, "id" | "position" | "isBankrupt"> | undefined,
): {
  rent: number;
  baseRent: number;
  isMonopolySet: boolean;
  ownerPresent: boolean;
  canTakeover: boolean;
  takeoverPrice: number;
} {
  if (!owner || owner.id === visitorId || owner.isBankrupt) {
    return {
      rent: 0,
      baseRent: 0,
      isMonopolySet: false,
      ownerPresent: false,
      canTakeover: false,
      takeoverPrice: 0,
    };
  }

  const ownerPresent = owner.position === tile.id;
  if (ownerPresent) {
    return {
      rent: 0,
      baseRent: 0,
      isMonopolySet: hasFullColorSet(board, tile),
      ownerPresent: true,
      canTakeover: false,
      takeoverPrice: 0,
    };
  }

  const { rent, baseRent, isMonopolySet } = calculateTileRent(board, tile);
  const canTakeover = tile.type === "PROPERTY" && (tile.houses ?? 0) < 5;
  const takeoverPrice = canTakeover ? calculateTakeoverPrice(tile) : 0;

  return {
    rent,
    baseRent,
    isMonopolySet,
    ownerPresent: false,
    canTakeover,
    takeoverPrice,
  };
}
