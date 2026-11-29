export const birds = [
  {
    id: 'eagle', name: '金雕', latin: 'Aquila chrysaetos', habitat: '高山旷野', group: '猛禽', width: 1955, height: 1029,
    intro: '深褐色的身体，颈后泛着金色的羽毛。金雕常在开阔山地上空盘旋，也会停栖在岩壁与山脊。眼前的近照，让猛禽细密的羽毛与钩状喙清晰可见。',
    features: ['粗壮、末端下弯的钩状喙', '头颈深褐，后颈羽毛呈金棕色', '大型猛禽，翅宽而长'],
    environment: '开阔山地、草原与岩崖。照片拍摄地点未提供，画面用于形态观察。',
    similar: '草原雕、白肩雕。鉴别需要综合后颈羽色、嘴角位置、翼形与年龄，单看金色头羽并不足够。',
    compare: 'falcon',
    traits: { beak: '粗壮钩喙，适于撕扯食物', plumage: '深褐色，后颈金棕色', body: '大型猛禽，宽长翼', habitat: '开阔山地、草原与岩崖' },
    hotspots: [
      { x: .286, y: .294, title: '钩状喙', text: '上喙末端明显下钩，喙基可见黄色蜡膜。这里观察的是原图中的喙部形态。' },
      { x: .566, y: .253, title: '眼与眉脊', text: '眼上方突出的眉脊与深色眼周，在近照中形成鲜明轮廓。眼色会随年龄与光线变化。' },
      { x: .735, y: .517, title: '金棕色颈羽', text: '后颈羽毛呈金棕色，是金雕的重要辨识线索之一，需结合其他特征判断。' },
    ],
  },
  {
    id: 'wallcreeper', name: '红翅旋壁雀', latin: 'Tichodroma muraria', habitat: '高山岩壁', group: '岩壁鸟类', width: 1079, height: 1345,
    intro: '灰色身体融入岩壁，朱红色翼斑却在移动间显露。红翅旋壁雀用细长、略下弯的喙探查岩石缝隙，在陡峭壁面上攀行觅食。',
    features: ['细长而略下弯的黑色喙', '灰色体羽与鲜红色翼斑', '沿岩壁攀行，在石缝中觅食'],
    environment: '多岩石的山地、陡崖与峡谷，常在岩缝附近活动。',
    similar: '䴓、旋木雀等也可在垂直表面活动。红翅旋壁雀的红色翼斑与细长下弯喙组合很有辨识度。',
    compare: 'crane',
    traits: { beak: '细长、略下弯，便于探入岩缝', plumage: '灰色身体，红黑相间的翅', body: '小型，适于在岩壁攀行', habitat: '高山岩壁、峡谷与石缝' },
    hotspots: [
      { x: .208, y: .722, title: '细长弯喙', text: '喙细而长，末端略向下弯，可伸入岩石缝隙寻找小型无脊椎动物。' },
      { x: .795, y: .438, title: '朱红色翼斑', text: '翅上醒目的朱红色羽区与黑色飞羽相邻。折翼时也能看到部分红斑。' },
      { x: .37, y: .477, title: '灰色体羽', text: '背部与头部的灰色细羽与岩壁色调接近。放大可以观察羽毛的细密纹理。' },
    ],
  },
  {
    id: 'crane', name: '黑颈鹤', latin: 'Grus nigricollis', habitat: '高原湿地', group: '湿地鸟类', width: 995, height: 666,
    intro: '黑色的头颈与浅灰色身体相接，修长双腿迈过浅水。黑颈鹤与青藏高原的湿地紧密相连，繁殖季常在高海拔沼泽与草甸活动。',
    features: ['黑色头颈，头顶有红色裸皮', '浅灰色体羽，尾后可见黑色羽区', '修长颈部与长腿'],
    environment: '高海拔湿地、沼泽、湖滨及湿草甸。冬季也会利用河谷与农田觅食。',
    similar: '灰鹤。注意黑颈范围、头部图案与体羽色块，幼鸟与成鸟的外观会有差异。',
    compare: 'wallcreeper',
    traits: { beak: '较长且直，适于地面与浅水觅食', plumage: '浅灰身体，黑色头颈与红色头顶', body: '大型涉禽，颈长腿长', habitat: '高原湿地、沼泽与湿草甸' },
    hotspots: [
      { x: .493, y: .227, title: '红色头顶', text: '头顶可见小块红色裸皮。它与黑色头颈、浅色体羽共同构成辨识线索。' },
      { x: .461, y: .375, title: '黑色颈部', text: '黑色从头部延伸至颈部，与身体的浅灰色形成明显色块对比。' },
      { x: .414, y: .55, title: '修长双腿', text: '细长双腿支撑涉水姿态。图中一腿站立，另一腿向前迈出。' },
    ],
  },
  {
    id: 'falcon', name: '隼类', latin: 'Falco sp.', pending: true, habitat: '开阔岩地', group: '猛禽', width: 1017, height: 595,
    intro: '这张照片记录了一只停在岩石上的隼类。浅色腹面有深色纵纹，背部偏褐。外观接近猎隼。',
    features: ['上喙末端下弯', '腹面浅色，有深色纵纹', '停栖岩石，体态紧凑'],
    environment: '照片呈现开阔岩地。拍摄地点与原始记录未提供，不能据此确认分布。',
    similar: '候选包括猎隼等隼类。需要检查头部纹路、背羽、体型与拍摄地点。', compare: 'eagle',
    traits: { beak: '短而下钩', plumage: '褐色背部，浅色腹面带纵纹', body: '体态紧凑，停栖岩上', habitat: '照片可见开阔岩地，地点未知' }, hotspots: [],
  },
  {
    id: 'rosefinch', name: '朱雀属', latin: 'Carpodacus sp.', pending: true, habitat: '雪地枝头', group: '山地雀鸟', width: 1075, height: 1229,
    intro: '玫红色羽毛在雪地中格外醒目。这只鸟具有粗短锥形喙，羽毛带有浅色细纹。照片支持朱雀属的观察判断。',
    features: ['粗短、锥形的喙', '玫红色体羽，带浅色纹理', '停栖在积雪的细枝上'],
    environment: '照片可见积雪与枝条。栖息地和拍摄地点需要原始记录补充。',
    similar: '大朱雀等朱雀属鸟类。应结合体型、翼部羽纹、性别与地点鉴别。', compare: 'wallcreeper',
    traits: { beak: '粗短锥形', plumage: '玫红色，带浅色细纹', body: '小型雀鸟，停栖枝条', habitat: '雪地枝头，拍摄地点未知' }, hotspots: [],
  },
  {
    id: 'soaring', name: '展翅猛禽', latin: '具体种待确认', pending: true, habitat: '云层上空', group: '猛禽', width: 1079, height: 1400,
    intro: '一只猛禽迎面展开双翼。阳光照亮了浅色翼下，深色羽端勾出两侧的轮廓。',
    features: ['双翼宽展', '翼下深浅相间', '尾羽展开呈扇形'], environment: '画面可见天空与云层，拍摄地点未知。',
    similar: '仅凭这张正面照片难以区分外形接近的猛禽，还需侧面影像与观测记录。', compare: 'eagle',
    traits: { beak: '正面视角下喙形细节有限', plumage: '翼下浅色，有深色羽斑', body: '翼宽，尾羽呈扇形', habitat: '云层上空' }, hotspots: []
  },
  {
    id: 'magpie', name: '黑白长尾鸟', latin: '具体种待确认', pending: true, habitat: '草地灌丛', group: '其他鸟类', width: 1069, height: 672,
    intro: '细枝之间，一道蓝色长尾延伸至草地。黑色头颈、白色肩腹与蓝色翼羽形成清晰的色块。',
    features: ['尾羽长而富有蓝色光泽', '头颈黑色', '肩腹可见白羽'], environment: '照片中可见草地和低矮灌木，具体地点未知。',
    similar: '羽色与体态接近鹊类，具体种需要结合分布及其他角度核实。', compare: 'wallcreeper',
    traits: { beak: '黑色，轮廓较直', plumage: '黑白体羽、蓝色翼尾', body: '尾长而窄', habitat: '草地与低矮灌木' }, hotspots: []
  },
  {
    id: 'hoopoe', name: '戴胜', latin: 'Upupa epops', habitat: '林缘与开阔地', group: '林缘鸟类', width: 1080, height: 1534,
    intro: '橙褐色冠羽、细长下弯的喙与黑白相间的翅羽，让戴胜在枝叶间很容易辨认。照片中的冠羽展开，能看到羽端的黑色斑纹。',
    features: ['橙褐色冠羽，羽端带黑色', '细长而向下弯曲的喙', '黑白相间的翼羽与尾羽'],
    environment: '常见于林缘、疏林、果园和草地等较开阔环境。此照片的拍摄地点未提供。',
    similar: '观察冠羽形态、长而下弯的喙，以及黑白相间的翼羽组合，可与其他具羽冠的鸟类区分。', compare: 'eagle',
    traits: { beak: '细长，下弯', plumage: '橙褐色冠羽，黑白翼纹', body: '中等体型，冠羽可展开', habitat: '林缘、疏林与开阔地' },
    hotspots: [
      { x: .37, y: .29, title: '下弯的长喙', text: '喙细长并向下弯曲，是戴胜醒目的形态特征。' },
      { x: .52, y: .39, title: '展开的冠羽', text: '头顶冠羽呈扇形展开，羽端可见黑色斑纹。' },
      { x: .58, y: .64, title: '黑白翼纹', text: '翅上的黑白条带与橙褐色体羽形成对比。' },
    ],
  },
  {
    id: 'tibetan-serin', name: '藏黄雀', latin: 'Spinus thibetanus', habitat: '高山林缘与灌丛', group: '山地雀鸟', width: 930, height: 750,
    intro: '这只小型雀鸟呈黄绿色，停在横枝上。短而锥形的喙、翼上的深色细纹与体羽颜色共同构成观察线索。',
    features: ['黄绿色体羽', '翼部可见深色羽纹', '短而锥形的喙'],
    environment: '活动环境包括山地林缘与灌丛。照片中的拍摄地点未提供。',
    similar: '与其他黄绿色雀鸟比较时，可同时观察喙形、翼纹、体型和分布记录，不能只凭一处羽色判断。', compare: 'rosefinch',
    traits: { beak: '短小、锥形', plumage: '黄绿色，翼羽带深色细纹', body: '小型雀鸟', habitat: '山地林缘与灌丛' },
    hotspots: [
      { x: .43, y: .44, title: '锥形喙', text: '喙短而呈锥形，适合夹取种子。' },
      { x: .58, y: .41, title: '黄绿色头羽', text: '头部与身体呈黄绿色，具体色调会受光线影响。' },
      { x: .68, y: .55, title: '翼部羽纹', text: '翼上深色羽纹与浅色羽缘形成细密条带。' },
    ],
  },
  {
    id: 'brown-breasted-woodpecker', name: '棕腹啄木鸟', latin: 'Dendrocopos hyperythrus', habitat: '山地森林', group: '啄木鸟', width: 1080, height: 1394,
    intro: '棕红色腹部与黑白相间的背部羽纹十分醒目。照片中它贴近树干停栖，可以观察啄木鸟适于攀附的脚和尾羽。',
    features: ['腹部呈棕红色', '背部与翼部有黑白相间的横纹', '短而坚实的喙，尾羽支撑攀附姿态'],
    environment: '栖息于山地森林，常在树干上活动和寻找食物。照片中的拍摄地点未提供。',
    similar: '与其他啄木鸟对照时，可观察腹部颜色、背部横纹和头部斑纹，并结合性别、年龄与分布信息。', compare: 'wallcreeper',
    traits: { beak: '短而坚实，适于啄击树干', plumage: '棕红腹部，黑白背纹', body: '适于贴附树干攀爬', habitat: '山地森林' },
    hotspots: [
      { x: .49, y: .35, title: '坚实的喙', text: '喙尖而坚实，适于敲击树皮并探查树干表面。' },
      { x: .36, y: .35, title: '头部斑纹', text: '头部可见红色与浅色羽区，观察时应同时留意喙基和眼周。' },
      { x: .47, y: .63, title: '棕红色腹羽', text: '腹部棕红色羽区与黑白相间的翼背羽纹形成明显对照。' },
    ],
  },
  {
    id: 'cuckoo', name: '杜鹃', latin: 'Cuculus sp.', habitat: '林地与灌丛', group: '森林鸟类', width: 884, height: 662,
    intro: '灰色体羽、横斑胸腹与展开的长翅呈现在这张飞行照片中。照片按杜鹃属记录，具体种需要结合地点、季节和更多形态线索判断。',
    features: ['灰色头部与背部', '胸腹部可见横斑', '飞行时双翼展开，尾羽较长'],
    environment: '杜鹃类常利用林地、林缘和灌丛环境。照片中的拍摄地点与季节未提供。',
    similar: '相近种可从眼环、喙基、胸腹横斑、尾羽和分布记录比较；单张飞行照片难以支持更细的种级判断。', compare: 'magpie',
    traits: { beak: '短而略向下弯', plumage: '灰色上体，胸腹具横斑', body: '长尾，飞行时双翼展开', habitat: '林地、林缘与灌丛' },
    hotspots: [
      { x: .42, y: .55, title: '头部与眼周', text: '头部呈灰色，眼周的色彩细节可用于与相似杜鹃类对照。' },
      { x: .46, y: .36, title: '展开的翼羽', text: '展开的翼羽显示飞行轮廓，翼形需要结合清晰侧面影像观察。' },
      { x: .63, y: .66, title: '胸腹横斑', text: '胸腹部的横斑是观察杜鹃类外形时可记录的特征。' },
    ],
  },
  {
    id: 'brown-headed-gull', name: '棕头鸥', latin: 'Chroicocephalus brunnicephalus', habitat: '高原湖泊与湿地', group: '鸥类', width: 1058, height: 1058,
    intro: '棕色头罩、红色喙和红色脚，与白色身体及灰色翼面形成对比。照片中的飞行姿态也展现了翼尖的深色羽区。',
    features: ['繁殖羽呈棕色头罩', '红色喙与红色脚', '灰色翼面，翼尖带深色羽区'],
    environment: '常见于湖泊、河流、沿海及其他湿地环境。照片中的拍摄地点与季节未提供。',
    similar: '与红嘴鸥等相似鸥类比较时，观察繁殖羽头罩颜色、喙脚颜色和翼尖斑纹，并考虑季节性换羽。', compare: 'crane',
    traits: { beak: '红色，轮廓细长', plumage: '棕色繁殖羽头罩，灰白体羽', body: '中型鸥类，翼长', habitat: '湖泊、河流与湿地' },
    hotspots: [
      { x: .84, y: .56, title: '棕色头罩', text: '头部呈棕色繁殖羽，羽色会随季节和繁殖状态变化。' },
      { x: .33, y: .34, title: '翼尖斑纹', text: '展开的翼尖可见深色飞羽与浅色斑块。' },
      { x: .60, y: .86, title: '红色脚部', text: '脚部呈红色，与红喙共同构成醒目的色彩线索。' },
    ],
  },
];

export const imagePath = bird => `./assets/${bird.id}.webp`;
export const thumbPath = bird => `./assets/${bird.id}-thumb.webp`;
export const getBird = id => birds.find(bird => bird.id === id) || birds[0];
export const questions = ['这只鸟有哪些辨识特征？', '它生活在什么环境？', '怎样与相似鸟类区分？'];

export function exampleAnswer(question, bird) {
  if (!bird) {
    if (question === '黑颈鹤生活在哪里？') return getBird('crane').environment;
    if (question === '金雕与草原雕怎样区分？') return getBird('eagle').similar;
    if (question === '红翅旋壁雀怎样觅食？') return getBird('wallcreeper').intro;
    if (question === '怎样开始观察一只鸟？') return '先观察轮廓与体态，再看喙形、头部图案、翼部色块和腿长。记录环境与地点。单一特征容易受光线、年龄和季节影响，最好交叉比对多个线索。';
    if (question === '如何保护高原鸟类？') return '保持观察距离，不追赶、不投喂，不接近巢位。使用望远镜或长焦，遵守保护地规定。分享照片时避免公开敏感巢址。';
    return null;
  }
  if (question === questions[0]) return `${bird.name}${bird.pending ? '的照片观察记录（具体物种待确认）' : '的主要辨识线索'}\n\n${bird.features.map((x, i) => `${i + 1}. ${x}`).join('\n')}\n\n${bird.hotspots.length ? '可以返回物种观察，点开照片热点查看局部。' : '这张照片尚未设置人工标注热点。'}`;
  if (question === questions[1]) return bird.environment;
  if (question === questions[2]) return bird.similar;
  return null;
}


