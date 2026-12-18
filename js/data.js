/* =========================================================
   향이네 농장 — 상품 데이터 & 주문 저장소
   ※ 달코미 가격은 기획서 확정값입니다.
   ※ 천혜향 가격은 작년(2025) 판매가 · 현재 품절 처리.
   ※ 카라향 가격과 설명은 예시값이니 실제 값으로 바꿔주세요.
   ※ 구글 시트 연결 시: 가격·onSale 을 바꾸면 apps-script/Code.gs 의 PRODUCTS 도 같이 바꾸고 새 버전으로 배포하세요.
   ========================================================= */

/* en: 상세 페이지 대제목 / onSale: true 면 메인 홈 Catalog(판매 중)에 노출 / soldOut: true 면 '품절' 표시(구매 불가) / gallery: 추가 사진 경로 배열 (없으면 대표 이미지 재사용) */
const PRODUCTS = [
  {
    id: 'cheonhyehyang-10k',
    en: 'Cheonhyehyang 10K',
    variety: '천혜향',
    name: '천혜향 상품 10K',
    summary: '향이 진하고 과즙이 풍부한 천혜향 · 크기와 모양을 고르게 선별한 상품 · 넉넉한 10kg 박스.',
    image: 'img/chunhyehyang/premium.jpeg',
    options: [
      { label: '10K', price: 87000 },
    ],
    onSale: false,
    soldOut: true,
    order: 1,
  },
  {
    id: 'cheonhyehyang-5k',
    en: 'Cheonhyehyang 5K',
    variety: '천혜향',
    name: '천혜향 상품 5K',
    summary: '향이 진하고 과즙이 풍부한 천혜향 · 크기와 모양을 고르게 선별한 상품 · 알맞은 5kg 박스.',
    image: 'img/chunhyehyang/premium.jpeg',
    options: [
      { label: '5K', price: 46000 },
    ],
    onSale: false,
    soldOut: true,
    order: 2,
  },
  {
    id: 'cheonhyehyang-b-10k',
    en: 'Cheonhyehyang B-Grade 10K',
    variety: '천혜향',
    name: '천혜향 비품 10K',
    summary: '모양은 조금 달라도 맛과 향은 그대로인 천혜향 비품 · 넉넉한 10kg 박스.',
    image: 'img/chunhyehyang/b-grade.jpeg',
    options: [
      { label: '10K', price: 62000 },
    ],
    onSale: false,
    soldOut: true,
    order: 3,
  },
  {
    id: 'cheonhyehyang-b-5k',
    en: 'Cheonhyehyang B-Grade 5K',
    variety: '천혜향',
    name: '천혜향 비품 5K',
    summary: '모양은 조금 달라도 맛과 향은 그대로인 천혜향 비품 · 알맞은 5kg 박스.',
    image: 'img/chunhyehyang/b-grade.jpeg',
    options: [
      { label: '5K', price: 35000 },
    ],
    onSale: false,
    soldOut: true,
    order: 4,
  },
  {
    id: 'dalkomi-9k',
    en: 'Dalkomi 9K',
    variety: '달코미',
    name: '달코미 9K',
    summary: '이름처럼 달콤한 향이네 농장의 대표 감귤 · 넉넉한 9kg 박스.',
    image: 'img/dalcomi/90k-web.jpg',
    options: [
      { label: '9K', price: 87000 },
    ],
    onSale: true,
    order: 5,
  },
  {
    id: 'dalkomi-4-5k',
    en: 'Dalkomi 4.5K',
    variety: '달코미',
    name: '달코미 4.5K',
    summary: '이름처럼 달콤한 향이네 농장의 대표 감귤 · 알맞은 4.5kg 박스.',
    image: 'img/dalcomi/45k-web.jpg',
    options: [
      { label: '4.5K', price: 47000 },
    ],
    onSale: true,
    order: 6,
  },
  {
    id: 'karahyang',
    en: 'Karahyang',
    variety: '카라향',
    name: '카라향 가정용',
    summary: '탱글한 식감과 산뜻한 단맛, 봄에 만나는 카라향.',
    image: 'images/karahyang.svg',
    options: [
      { label: '3kg', price: 30000 },   // 예시 가격
      { label: '5kg', price: 46000 },   // 예시 가격
    ],
    onSale: false,
    order: 7,
  },
  {
    id: 'karahyang-gift',
    en: 'Karahyang Gift',
    variety: '카라향',
    name: '카라향 선물용',
    summary: '고른 크기로 선별해 정성껏 포장한 선물용 카라향.',
    image: 'images/karahyang-gift.svg',
    options: [
      { label: '3kg', price: 37000 },   // 예시 가격
      { label: '5kg', price: 56000 },   // 예시 가격
    ],
    onSale: false,
    order: 8,
  },
];

const VARIETIES = ['천혜향', '카라향', '달코미'];

/* 품종별 맛있게 먹는 방법 (상품 상세 페이지 '먹는 방법'에 표시) */
const EAT_TIPS = {
  천혜향: [
    { title: '2~3일 두었다가', text: '서늘한 실온에 2~3일 두면 신맛이 줄고 단맛과 향이 살아나요.' },
    { title: '칼로 잘라서', text: '껍질이 얇고 과육에 붙어 있어요. 4~6등분해 웨지 모양으로 드세요.' },
    { title: '살짝 차갑게', text: '드시기 1~2시간 전에 냉장고에 넣어두면 더 상큼해요.' },
    { title: '생과즙으로', text: '과즙이 많아 그대로 짜서 주스로 즐겨도 좋아요.' },
  ],
  달코미: [
    { title: '손으로 까서', text: '껍질이 잘 벗겨져 손으로 까서 바로 드시면 돼요.' },
    { title: '살짝 차갑게', text: '냉장고에 30분~1시간 두면 단맛이 더 또렷해져요.' },
    { title: '얼려서 셔벗처럼', text: '알맹이를 떼어 얼리면 시원한 간식이 돼요.' },
    { title: '1~2주 안에', text: '받으신 뒤 1~2주 안에 드시면 가장 맛있어요.' },
  ],
  카라향: [
    { title: '손으로 까서', text: '껍질이 얇고 잘 벗겨져 손으로 쉽게 까져요.' },
    { title: '알맹이째', text: '속껍질이 얇아 알맹이째 드셔도 부드러워요.' },
    { title: '살짝 차갑게', text: '냉장 보관 후 차갑게 드시면 상큼함이 살아나요.' },
    { title: '곁들여서', text: '요거트나 샐러드에 올려도 잘 어울려요.' },
  ],
};

const won = (n) => n.toLocaleString('ko-KR') + '원';
const minPrice = (p) => Math.min(...p.options.map((o) => o.price));
// 판매 전(준비 중) 상품: 가격 대신 '준비 중' 표시 · 품절 상품은 지난 판매가를 그대로 보여줌
const isPreparing = (p) => !p.onSale && !p.soldOut;
/* 예전 상품 주소(id)로 들어와도 새 상품으로 연결 */
const OLD_IDS = { dalkomi: 'dalkomi-9k', cheonhyehyang: 'cheonhyehyang-10k', 'cheonhyehyang-b': 'cheonhyehyang-b-10k' };
const findProduct = (id) => PRODUCTS.find((p) => p.id === id || p.id === OLD_IDS[id]);

/* ---------------- 주문 상태 ---------------- */
const PAY = { WAIT: '입금 대기', DONE: '입금 완료', CANCEL: '취소' };
const SHIP = { NONE: '미처리', READY: '배송 준비', SHIPPING: '배송 중', DONE: '배송 완료', CANCEL: '취소' };

/* ---------------- 주문 저장소 (localStorage) ---------------- */
const ORDER_KEY = 'hyangine_orders_v1';

const OrderStore = {
  all() {
    const raw = localStorage.getItem(ORDER_KEY);
    if (raw) {
      try { return JSON.parse(raw); } catch (e) { /* fallthrough → reseed */ }
    }
    const seeded = seedOrders();
    this.save(seeded);
    return seeded;
  },
  save(list) {
    localStorage.setItem(ORDER_KEY, JSON.stringify(list));
  },
  add(order) {
    const list = this.all();
    list.unshift(order);
    this.save(list);
    return order;
  },
  reset() {
    localStorage.removeItem(ORDER_KEY);
    return this.all();
  },
};

function makeOrderNo(date, seq) {
  const d = new Date(date);
  const ymd = `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}`;
  return `HF${ymd}-${String(seq).padStart(4, '0')}`;
}

/* 데모용 샘플 주문 (결정적 생성) */
function seedOrders() {
  const names = ['김민지', '이서준', '박지우', '최하은', '정도윤', '강서연', '조예준', '윤지아', '장시우', '임수아', '한유준', '오채원', '서지호', '신다은', '권태민', '황보람', '안소율', '송하준', '류지민', '전은우', '홍나연', '고건우', '문서아', '양준서'];
  const addrs = ['서울 마포구 월드컵로 12 101동 1203호', '경기 성남시 분당구 판교로 45', '부산 해운대구 센텀중앙로 78 3층', '대전 유성구 대학로 99', '광주 서구 상무대로 120 502호', '인천 연수구 송도과학로 32'];
  const states = [
    [PAY.WAIT, SHIP.NONE], [PAY.WAIT, SHIP.NONE], [PAY.WAIT, SHIP.NONE],
    [PAY.DONE, SHIP.NONE], [PAY.DONE, SHIP.NONE],
    [PAY.DONE, SHIP.READY], [PAY.DONE, SHIP.READY],
    [PAY.DONE, SHIP.SHIPPING], [PAY.DONE, SHIP.SHIPPING],
    [PAY.DONE, SHIP.DONE], [PAY.DONE, SHIP.DONE],
    [PAY.CANCEL, SHIP.CANCEL],
  ];
  const base = new Date('2026-12-17T10:00:00+09:00').getTime();
  let rnd = 7;
  const rand = () => { rnd = (rnd * 9301 + 49297) % 233280; return rnd / 233280; };

  return names.map((name, i) => {
    const p = PRODUCTS[Math.floor(rand() * PRODUCTS.length)];
    const opt = p.options[Math.floor(rand() * p.options.length)];
    const qty = rand() > 0.75 ? 2 : 1;
    const at = new Date(base - i * (3.3 * 3600 * 1000) - Math.floor(rand() * 3600 * 1000));
    const [pay, ship] = states[Math.floor(rand() * states.length)];
    const phone = `010-${String(1000 + Math.floor(rand() * 8999))}-${String(1000 + Math.floor(rand() * 8999))}`;
    const gift = rand() > 0.7; // 선물: 보내는 분 ≠ 받는 분
    return {
      id: `o${i + 1}`,
      no: makeOrderNo(at, 24 - i),
      createdAt: at.toISOString(),
      customer: name,
      phone,
      recipient: gift ? { name: names[(i + 7) % names.length], phone: `010-${String(2000 + i * 37)}-${String(5000 + i * 53)}`, address: addrs[(i + 3) % addrs.length] }
                      : { name, phone, address: addrs[i % addrs.length] },
      depositor: rand() > 0.85 ? `${name.slice(0, 1)}OO` : name,
      productId: p.id,
      productName: p.name,
      option: opt.label,
      qty,
      amount: opt.price * qty,
      pay,
      ship,
    };
  });
}

/* ---------------- 내 주문 (이 기기에만 저장) ----------------
   주문하면 주문번호·연락처·요약을 브라우저에 저장해 두고,
   Orders 페이지에서 최신 입금·배송 상태를 다시 불러옵니다. */
const MyOrders = {
  KEY: 'hyangine_my_orders',
  all() {
    try { return JSON.parse(localStorage.getItem(this.KEY)) || []; } catch (e) { return []; }
  },
  save(list) { localStorage.setItem(this.KEY, JSON.stringify(list.slice(0, 50))); },
  upsert(order) {
    const list = this.all().filter((x) => x.no !== order.no);
    list.unshift(order);
    list.sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)));
    this.save(list);
  },
  remove(no) { this.save(this.all().filter((x) => x.no !== no)); },
};

function formatDateTime(iso) {
  const d = new Date(iso);
  const p = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}.${p(d.getMonth() + 1)}.${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`;
}
