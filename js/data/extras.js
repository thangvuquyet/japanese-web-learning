window.JA = window.JA || {};
JA.cheers = ['Chính xác!', 'Đúng rồi!', 'Chuẩn luôn!', 'いいね！ Tốt lắm!', 'すごい！ Giỏi đấy!', 'Quá ổn!', 'Nhớ rất chắc!', 'Đúng, tiếp nào!'];
JA.comforts = ['Chưa đúng, xem lại nhé', 'Gần đúng rồi', 'Không sao, câu này sẽ quay lại', 'Sai một chút thôi', 'Ghi nhớ đáp án rồi đi tiếp'];
JA.tips = [
  ['🔁', 'Học ít mà đều', '20–30 phút mỗi ngày tốt hơn ba tiếng vào cuối tuần. Ôn thẻ đến hạn trước, rồi mới học bài mới.'],
  ['あ', 'Thuộc kana trong 2–3 tuần', 'Đừng học từ vựng bằng romaji. Đọc thật nhiều từ viết bằng kana cho tới khi nhìn là đọc được ngay, không phải "dịch" sang chữ Latin.'],
  ['漢', 'Dùng Hán Việt làm cầu nối', 'Khoảng 60% từ tiếng Việt gốc Hán. 学生 (học sinh) đọc がくせい; 電話 (điện thoại) đọc でんわ. Nhớ âm On theo Hán Việt nhanh hơn nhiều so với học thuộc lòng.'],
  ['⚠️', 'Cẩn thận bẫy Hán Việt', 'Có những từ Hán Việt lệch nghĩa: 勉強 (miễn cưỡng) là "học", 大丈夫 (đại trượng phu) là "không sao", 手紙 (thủ chỉ) là "lá thư".'],
  ['🗣️', 'Nghe trường âm và âm ngắt', 'おばさん (cô) khác おばあさん (bà); きて (đến đi) khác きって (con tem). Nghe chậm, đọc to, đếm nhịp bằng ngón tay.'],
  ['🧱', 'Học ngữ pháp theo mẫu câu', 'Tiếng Nhật đặt động từ ở cuối câu và dùng trợ từ は が を に で. Học cả cụm (〜を 食べます) thay vì từng từ riêng lẻ.'],
  ['🎧', 'Shadowing mỗi ngày', 'Nghe một câu, dừng lại, nói theo đúng nhịp và ngữ điệu. 5 phút mỗi ngày giúp tai và miệng quen nhanh hơn.'],
  ['📝', 'Làm đề thật trước kỳ thi', 'JLPT thi Chủ nhật đầu tiên của tháng 7 và tháng 12. Một tháng trước kỳ thi, làm đề mẫu chính thức trên jlpt.jp và sách 公式問題集.']
];
JA.falseFriends = [
  ['勉強', 'miễn cưỡng', 'học tập'], ['大丈夫', 'đại trượng phu', 'không sao, ổn'], ['手紙', 'thủ chỉ (giấy tay)', 'lá thư'], ['高校', 'cao hiệu', 'trường cấp ba'],
  ['新聞', 'tân văn', 'tờ báo'], ['留守', 'lưu thủ', 'vắng nhà'], ['迷惑', 'mê hoặc', 'phiền hà'], ['遠慮', 'viễn lự', 'ngại ngùng, khách sáo'], ['用意', 'dụng ý', 'chuẩn bị'],
  ['工夫', 'công phu', 'tìm cách, xoay xở'], ['結構', 'kết cấu', 'khá, đủ rồi'], ['無理', 'vô lý', 'quá sức, không thể'], ['床', 'sàng (giường)', 'sàn nhà']
];
JA.speakTasks = [
  { lv: 5, q: 'じこしょうかいを してください。', vi: 'Hãy tự giới thiệu bản thân.', keys: ['わたし', 'です', 'ベトナム', 'なまえ'], min: 30, model: '{初|はじ}めまして。わたしは クアン・タンです。ベトナムから {来|き}ました。{会社員|かいしゃいん}です。どうぞ よろしく おねがいします。' },
  { lv: 5, q: 'あなたの かぞくに ついて {話|はな}して ください。', vi: 'Hãy nói về gia đình bạn.', keys: ['かぞく', '{人|にん}', 'つま', '{妻|つま}'], min: 30, model: 'わたしの かぞくは {三人|さんにん}です。{妻|つま}と {子|こ}どもが います。{妻|つま}は とても やさしいです。' },
  { lv: 5, q: 'まいにち {何|なに}を しますか。', vi: 'Hằng ngày bạn làm gì?', keys: ['{起|お}きます', 'ます', '{朝|あさ}', '{会社|かいしゃ}'], min: 30, model: '{毎朝|まいあさ} {六時|ろくじ}に {起|お}きます。{七時半|しちじはん}に {会社|かいしゃ}へ {行|い}きます。{夜|よる}は {日本語|にほんご}を {勉強|べんきょう}します。' },
  { lv: 4, q: 'しゅうまつは どう すごしましたか。', vi: 'Cuối tuần bạn đã trải qua thế nào?', keys: ['しゅうまつ', '{週末|しゅうまつ}', 'ました'], min: 40, model: '{週末|しゅうまつ}は {家族|かぞく}と {公園|こうえん}へ {行|い}きました。{天気|てんき}が よかったので、たくさん {歩|ある}きました。とても {楽|たの}しかったです。' },
  { lv: 4, q: 'どうして {日本語|にほんご}を {勉強|べんきょう}して いますか。', vi: 'Tại sao bạn học tiếng Nhật?', keys: ['から', 'ので', '{日本語|にほんご}'], min: 40, model: '{仕事|しごと}で {日本|にほん}の {会社|かいしゃ}と {話|はな}す ことが {多|おお}いので、{日本語|にほんご}を {勉強|べんきょう}して います。いつか {日本|にほん}へ {旅行|りょこう}したいです。' },
  { lv: 3, q: '{最近|さいきん} がんばって いる ことに ついて {話|はな}して ください。', vi: 'Nói về điều bạn đang cố gắng dạo gần đây.', keys: ['ように', 'ています', '{毎日|まいにち}'], min: 60, model: '{最近|さいきん}、{毎朝|まいあさ} {三十分|さんじゅっぷん} {日本語|にほんご}を {勉強|べんきょう}する ように して います。{最初|さいしょ}は {大変|たいへん}でしたが、だんだん {慣|な}れて きました。{今年|ことし}の {十二月|じゅうにがつ}に N3を {受|う}ける つもりです。' }
];
