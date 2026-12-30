/* Phần để học: khái niệm, kiến thức theo từng bài và kịch bản "xem từng bước".
   DEFS: giải thích 20 chủ đề chấm điểm. CONCEPTS: kiến thức nền. KNOW: bài nào cần gì.
   FLOWS: mỗi bước là [dây 'a>b' trong lời giải mẫu, câu giải thích]; '@a' là dừng ở một thành phần. */
const DEFS = {
  race: ['Hai người cùng đọc một giá trị rồi cùng ghi đè lên nhau, kết quả phụ thuộc ai nhanh hơn.', 'Kho còn 1 vé. A và B cùng thấy "còn 1", cả hai cùng mua. Một vé bán cho hai người.'],
  lock: ['Một chiếc chìa khoá dùng chung giữa nhiều máy. Ai cầm thì được làm, người khác phải chờ.', 'Giữ ghế trong 10 phút để khách thanh toán. Hết 10 phút, khoá tự nhả.'],
  idem: ['Làm một lần hay nhiều lần đều ra cùng kết quả. Mỗi yêu cầu mang một mã riêng, gặp lại mã cũ thì trả kết quả cũ.', 'Mạng chậm, khách bấm "Thanh toán" hai lần. Hệ thống chỉ trừ tiền một lần.'],
  txn: ['Transaction gộp nhiều thao tác: hoặc xong hết, hoặc coi như chưa làm gì. Isolation quy định các transaction chạy song song được thấy gì của nhau.', 'Chuyển tiền: trừ A và cộng B phải cùng thành công. Không thể trừ A xong rồi dừng.'],
  cons: ['Các bản sao dữ liệu có giống nhau tại mọi lúc không. Mạnh: đọc luôn thấy bản mới nhất. Sau cùng: lệch một lúc rồi khớp lại.', 'Số dư ngân hàng cần nhất quán mạnh. Số lượt thích trễ vài giây không sao.'],
  order: ['Các sự kiện của cùng một đối tượng phải được xử lý đúng thứ tự đã xảy ra.', '"Tạo đơn" rồi "Huỷ đơn". Nếu xử lý ngược, đơn đã huỷ lại sống dậy.'],
  hscale: ['Scale dọc: đổi sang máy mạnh hơn. Scale ngang: thêm nhiều máy giống nhau.', 'Quán đông khách: thuê một đầu bếp giỏi hơn (dọc), hoặc thuê thêm ba đầu bếp (ngang).'],
  lb: ['Người đứng cửa chia khách vào các quầy, và không chỉ khách vào quầy đang đóng.', '12 server giống nhau, load balancer chia đều request cho từng cái.'],
  cache: ['Để sẵn dữ liệu hay dùng ở nơi lấy nhanh, khỏi phải hỏi database mỗi lần.', 'Đọc Redis mất khoảng 1 ms, đọc database mất 5 đến 10 ms và tốn tài nguyên hơn nhiều.'],
  dbscale: ['Các cách để database chịu thêm tải. Phải biết đang nghẽn ở đọc hay ở ghi, vì cách chữa khác nhau.', 'Đọc nhiều: thêm bản sao chỉ đọc. Ghi nhiều: chia dữ liệu ra nhiều máy.'],
  async: ['Nhận việc trước, làm sau. Người dùng không phải chờ phần việc nặng.', 'Tải video lên xong là thấy "đang xử lý" ngay, việc chuyển mã chạy phía sau.'],
  shard: ['Cắt dữ liệu thành nhiều phần, mỗi máy giữ một phần. Shard key quyết định dòng nào về máy nào.', 'User có id chẵn ở máy 1, id lẻ ở máy 2. Mỗi máy chỉ gánh một nửa.'],
  bp: ['Bottleneck là chỗ chậm nhất, nó quyết định tốc độ cả hệ thống. Backpressure là cách nói "chậm lại" khi quá tải.', 'Hàng đợi dài quá thì tạm ngừng nhận khách, thay vì để cả quán đứng hình.'],
  detect: ['Biết được một máy đã chết để ngừng gửi việc cho nó.', 'Cứ 5 giây load balancer hỏi thăm một lần. Ba lần không trả lời thì loại khỏi danh sách.'],
  retry: ['Timeout: chờ quá lâu thì bỏ. Retry: thử lại, lần sau chờ lâu hơn lần trước và lệch nhau một chút.', 'Thử lại sau 1, 2, 4 giây cộng một khoảng ngẫu nhiên, để nghìn client không cùng gọi lại một lúc.'],
  breaker: ['Cầu dao tự ngắt. Dịch vụ kia lỗi liên tục thì ngừng gọi một lúc và trả phương án dự phòng.', 'Cổng thanh toán sập: nhận đơn ở trạng thái "chờ thanh toán" thay vì treo cả trang.'],
  repl: ['Giữ nhiều bản sao dữ liệu trên nhiều máy. Máy chính chết thì một bản sao lên thay.', 'Database chính hỏng, replica lên làm chính sau khoảng nửa phút.'],
  dlq: ['Ngăn riêng cho những message thử nhiều lần vẫn lỗi, để không chặn các message khác.', 'Email sai định dạng lỗi 5 lần thì chuyển sang DLQ, 10.000 email sau vẫn gửi bình thường.'],
  dr: ['Kế hoạch khi mất cả trung tâm dữ liệu. RPO: được phép mất bao nhiêu dữ liệu. RTO: được phép ngừng bao lâu.', 'RPO 5 phút, RTO 1 giờ: mất tối đa 5 phút dữ liệu và chạy lại trong 1 giờ.'],
  obs: ['Nhìn được bên trong hệ thống qua ba thứ: metrics (con số), log (nhật ký), trace (đường đi của một request).', 'Metrics báo có lỗi, trace chỉ ra lỗi ở đâu, log cho biết vì sao.'],
};

/* k, tên, là gì, ví dụ, cần nhớ */
const CONCEPTS = [
  { k: 'num', n: 'Con số cần nhớ', d: 'Bậc độ lớn để biết một máy gánh được chừng nào. App cũng mô phỏng bằng các số này.', eg: 'Redis: khoảng 1 ms, 100.000 lệnh mỗi giây. SQL: 5 đến 10 ms, vài nghìn đến 10.000 lượt ghi mỗi giây. Server ứng dụng: 1.000 đến 8.000 request mỗi giây. Kafka: 10.000 message mỗi giây trên một partition.', r: 'Số thật tuỳ cấu hình và loại truy vấn. Muốn chắc thì phải đo.', u: 'core-concepts/numbers-to-know' },
  { k: 'est', n: 'Ước lượng nhanh', d: 'Đổi "bao nhiêu người dùng" thành "bao nhiêu request mỗi giây" trước khi chọn công nghệ.', eg: 'Một ngày có 86.400 giây, làm tròn 100.000. 1 triệu request mỗi ngày là khoảng 12 mỗi giây, 1 tỉ là khoảng 12.000.', r: 'Nhân thêm 3 đến 10 lần cho giờ cao điểm. Con số chỉ cần đúng bậc độ lớn.', u: 'core-concepts/numbers-to-know' },
  { k: 'sla', n: 'Độ khả dụng 99,9% nghĩa là gì', d: 'Tỉ lệ thời gian hệ thống phục vụ được.', eg: '99% là ngừng khoảng 7 giờ mỗi tháng. 99,9% là 43 phút. 99,99% là hơn 4 phút.', r: 'Các thành phần nối tiếp thì nhân với nhau: 5 thành phần, mỗi cái 99,9%, còn khoảng 99,5%.' },
  { k: 'stateless', n: 'Stateless', d: 'Server không nhớ gì về người dùng giữa hai request. Phiên đăng nhập để ở Redis hoặc trong token.', eg: 'Request đầu vào máy 1, request sau vào máy 7, kết quả vẫn đúng.', r: 'Đây là điều kiện để thêm bớt server thoải mái.' },
  { k: 'aside', n: 'Cache-aside', d: 'Cách dùng cache phổ biến nhất: hỏi cache trước, không có thì đọc database rồi cất vào cache.', eg: 'Tỉ lệ có sẵn trong cache là 95% thì database chỉ còn nhận 5% lượt đọc.', r: 'Khi dữ liệu gốc đổi, xoá key trong cache sau khi ghi database.', u: 'core-concepts/caching' },
  { k: 'hot', n: 'Hot key', d: 'Một key được truy cập nhiều gấp hàng nghìn lần key khác, làm một máy quá tải trong khi các máy còn lại rảnh.', eg: 'Link của một ngôi sao, hoặc quảng cáo giữa trận chung kết.', r: 'Giữ thêm bản sao trong RAM của server, hoặc thêm số ngẫu nhiên (salt) vào key.' },
  { k: 'b62', n: 'Base62 và sinh mã ngắn', d: 'Viết một con số bằng 62 ký tự a–z, A–Z, 0–9 để nó ngắn lại.', eg: '6 ký tự biểu diễn được khoảng 57 tỉ mã, 7 ký tự khoảng 3.500 tỉ.', r: 'Dùng bộ đếm thì không trùng. Dùng số ngẫu nhiên thì phải để database kiểm tra trùng.' },
  { k: 'sql', n: 'SQL hay NoSQL', d: 'SQL mạnh về quan hệ và transaction. NoSQL dễ chia ra nhiều máy khi lượng ghi rất lớn.', eg: 'Đơn hàng, thanh toán: SQL. Tin nhắn, log, sự kiện: NoSQL.', r: 'Chưa chắc thì chọn SQL. Một máy tốt chịu được hàng nghìn lượt ghi mỗi giây.', u: 'core-concepts/data-modeling' },
  { k: 'index', n: 'Index', d: 'Mục lục của bảng dữ liệu, giúp tìm một dòng mà không phải đọc cả bảng.', eg: 'Tìm trong 100 triệu dòng: có index mất vài ms, không có thì mất hàng chục giây.', r: 'Mỗi index làm lệnh ghi chậm thêm một chút. Chỉ tạo cho cột hay dùng để tìm.', u: 'core-concepts/db-indexing' },
  { k: 'cap', n: 'Định lý CAP', d: 'Khi mạng giữa các máy bị đứt, phải chọn: trả lời sai lệch (ưu tiên sẵn sàng) hoặc từ chối trả lời (ưu tiên đúng).', eg: 'Bán vé chọn đúng, thà báo lỗi. Bảng tin chọn sẵn sàng, thà hiện bài hơi cũ.', r: 'Chỉ phải chọn khi mạng đứt. Lúc bình thường, đánh đổi là giữa độ trễ và nhất quán.', u: 'core-concepts/cap-theorem' },
  { k: 'cdn', n: 'CDN', d: 'Mạng máy chủ đặt khắp thế giới, giữ bản sao file ở gần người dùng.', eg: 'Người ở Hà Nội lấy ảnh từ máy chủ tại Việt Nam hoặc Singapore, không phải từ Mỹ.', r: 'Hợp với file ít đổi. File đổi nội dung thì đổi luôn tên file.' },
  { k: 'presign', n: 'Presigned URL', d: 'Link có chữ ký và hạn dùng, cho phép client tải file thẳng lên object storage.', eg: 'Video 2 GB đi thẳng từ điện thoại lên S3, server chỉ cấp link.', r: 'File lớn nên chia thành nhiều phần để đứt mạng thì tải tiếp được.', u: 'patterns/large-blobs' },
  { k: 'qk', n: 'Queue hay Kafka', d: 'Queue: mỗi việc giao cho một người, xong là xoá. Kafka: cuốn nhật ký, nhiều nhóm cùng đọc và đọc lại được.', eg: 'Gửi email: queue. Một sự kiện "đơn hàng mới" mà kho, kế toán, phân tích đều cần: Kafka.', r: 'Trong Kafka, số worker chạy song song không vượt được số partition.', u: 'deep-dives/kafka' },
  { k: 'deliver', n: 'Giao ít nhất một lần', d: 'Queue thà giao trùng còn hơn làm mất. Vì vậy worker phải chịu được việc nhận lại message cũ.', eg: 'Worker làm xong nhưng chết trước khi báo, queue giao lại cho worker khác.', r: '"Đúng một lần" thực ra là giao ít nhất một lần cộng với idempotency.' },
  { k: 'cdc', n: 'Outbox và CDC', d: 'Cách phát sự kiện mà không lệch với database. Outbox ghi sự kiện vào một bảng trong cùng transaction. CDC đọc thẳng nhật ký của database.', eg: 'Ghi đơn xong rồi server chết trước khi gửi Kafka: có outbox thì sự kiện vẫn còn trong bảng và sẽ được gửi.', r: 'Đừng ghi database rồi gửi Kafka bằng hai lệnh rời nhau.' },
  { k: 'saga', n: 'Saga', d: 'Chuỗi nhiều bước ở nhiều service. Bước sau hỏng thì chạy bước bù để hoàn lại các bước trước.', eg: 'Giữ hàng, thu tiền, chốt đơn. Thu tiền thất bại thì trả hàng về kho.', r: 'Mỗi bước và mỗi bước bù đều phải idempotent.', u: 'patterns/multi-step-processes' },
  { k: 'wsk', n: 'WebSocket', d: 'Đường dây mở sẵn hai chiều, server chủ động gửi tin mà client không cần hỏi.', eg: 'Chat, vị trí tài xế, bảng giá. Hỏi mỗi vài giây (polling) thì vừa trễ vừa tốn.', r: 'Mỗi server chỉ biết người đang nối vào nó, nên cần kênh chung để chuyển tin giữa các server.', u: 'patterns/realtime-updates' },
  { k: 'fan', n: 'Fan-out khi ghi hay khi đọc', d: 'Khi ghi: đăng bài là chép sẵn vào bảng tin từng follower. Khi đọc: mở app mới đi gom bài.', eg: '200 follower thì chép sẵn. 50 triệu follower thì để lúc đọc mới lấy.', r: 'Hệ thống thật thường kết hợp cả hai.' },
  { k: 'bucket', n: 'Token bucket', d: 'Mỗi người có một xô đựng token, đổ thêm đều đặn. Mỗi request lấy một token, hết thì bị từ chối.', eg: 'Xô 10 token, thêm 1 token mỗi giây: gọi dồn 10 lần được, sau đó mỗi giây một lần.', r: 'Kiểm tra và trừ token phải là một thao tác nguyên tử, thường viết bằng Lua trong Redis.' },
  { k: 'window', n: 'Cửa sổ thời gian và dữ liệu tới trễ', d: 'Gộp sự kiện theo từng khoảng, ví dụ mỗi phút. Watermark là mốc "chắc không còn sự kiện cũ hơn nữa" để chốt số.', eg: '10.000 click trong phút 10:05 thành một dòng "quảng cáo A: 10.000".', r: 'Chờ lâu thì số đúng hơn nhưng báo cáo trễ hơn.' },
  { k: 'leader', n: 'Bầu leader', d: 'Nhiều bản chạy dự phòng nhưng mỗi lúc chỉ một bản làm việc. Bản đó giữ khoá có hạn và gia hạn đều.', eg: 'Scheduler chính chết, khoá hết hạn sau 10 giây, bản dự phòng lên thay.', r: 'Dùng fencing token để bản cũ tỉnh lại không ghi nhầm.', u: 'deep-dives/zookeeper' },
  { k: 'split', n: 'Tách đọc và ghi', d: 'Hai service riêng cho hai loại việc có lượng tải và yêu cầu khác nhau.', eg: 'Xem vé đông gấp 30 lần đặt vé. Tách ra thì người xem không làm nghẽn người mua.', r: 'Chỉ tách khi hai bên lệch nhau rõ. Hệ thống nhỏ cứ để một service.' },
];

const KNOW = {
  bitly: ['est', 'num', 'b62', 'aside', 'hot', 'index', 'split'], ticket: ['split', 'cap', 'aside', 'sla', 'saga'], pay: ['deliver', 'cdc', 'saga', 'sql', 'cap'],
  flash: ['est', 'hot', 'deliver', 'qk', 'cdn'], chat: ['wsk', 'qk', 'deliver', 'sql', 'stateless'], feed: ['fan', 'aside', 'qk', 'cdn', 'hot'],
  video: ['presign', 'cdn', 'deliver', 'aside', 'est'], adclick: ['window', 'hot', 'qk', 'deliver', 'est'], limit: ['bucket', 'stateless', 'aside', 'sla'],
  noti: ['qk', 'deliver', 'cdc', 'sla'], jobs: ['leader', 'deliver', 'index', 'qk'], checkout: ['saga', 'cdc', 'sla', 'cap', 'stateless'], crawler: ['deliver', 'qk', 'bucket', 'est'],
};

const FLOWS = {
  bitly: [
    { n: 'Có người bấm link ngắn', s: [['u>g', 'Trình duyệt mở link ngắn, ví dụ /aZ3k9. Request đi vào API gateway.'], ['g>r', 'Gateway thấy đây là lượt đọc nên chuyển cho service Chuyển hướng.'], ['r>c', 'Service hỏi Redis trước: "aZ3k9 là link nào?". Khoảng 95% lượt có câu trả lời ngay tại đây.'], ['r>d', 'Redis không có thì mới đọc database, rồi cất kết quả vào Redis cho lần sau.'], ['@r', 'Service trả mã 302 kèm link gốc. Trình duyệt tự nhảy sang trang đích.']] },
    { n: 'Có người tạo link mới', s: [['u>g', 'Người dùng gửi link dài. Gateway kiểm tra người này có tạo quá nhiều link không.'], ['g>w', 'Lượt ghi được chuyển cho service Tạo link, tách hẳn với lượt bấm.'], ['w>k', 'Service xin một số chưa ai dùng từ bộ đếm, rồi đổi sang base62 thành mã ngắn.'], ['w>d', 'Lưu cặp mã và link gốc. Mã là khoá chính, nên lỡ trùng thì database từ chối và service xin số khác.'], ['@w', 'Trả link ngắn cho người dùng. Chưa cần ghi vào cache, lượt bấm đầu tiên sẽ tự nạp.']] },
  ],
  ticket: [
    { n: 'Xem sơ đồ ghế', s: [['u>cd', 'Ảnh, CSS, JavaScript lấy từ CDN, không chạm tới server.'], ['u>g', 'Yêu cầu xem ghế đi vào gateway.'], ['g>es', 'Lượt xem được chuyển cho Event service.'], ['es>c', 'Sơ đồ ghế thường có sẵn trong Redis.'], ['es>d', 'Không có thì đọc database. Ghế hiển thị có thể cũ vài giây, vì bước đặt vé sẽ kiểm tra lại.']] },
    { n: 'Đặt một ghế', s: [['g>bs', 'Lượt đặt vé đi vào Booking service, tách khỏi đám đông đang xem.'], ['bs>k', 'Giữ khoá cho ghế trong 10 phút. Ai tới sau thấy ghế đang được giữ.'], ['bs>p', 'Khách thanh toán qua cổng bên ngoài.'], ['bs>d', 'Trả tiền xong, ghi "đã bán" kèm kiểm tra version. Dù khoá có trục trặc, database vẫn chặn bán trùng.'], ['@k', 'Khách bỏ đi giữa chừng thì sau 10 phút khoá tự hết hạn, ghế mở bán lại.']] },
  ],
  pay: [
    { n: 'Thu tiền một giao dịch', s: [['u>g', 'Merchant gửi yêu cầu thu tiền, kèm một idempotency key.'], ['g>s', 'Payment API kiểm tra key này đã xử lý chưa. Rồi thì trả luôn kết quả cũ.'], ['s>d', 'Ghi giao dịch ở trạng thái "đang chờ" vào sổ cái, rồi trả lời merchant ngay.'], ['d>k', 'CDC đọc nhật ký của database và đưa giao dịch mới sang Kafka. Không cần thêm lệnh ghi thứ hai.'], ['k>w', 'Worker nhận giao dịch. Cùng một giao dịch luôn vào cùng partition nên đúng thứ tự.'], ['w>b', 'Worker gọi ngân hàng, có timeout và circuit breaker. Không rõ kết quả thì hỏi lại bằng đúng key cũ.'], ['w>q', 'Thử nhiều lần vẫn lỗi thì chuyển sang hàng chờ để người xử lý tay.']] },
  ],
  flash: [
    { n: 'Bấm mua lúc mở bán', s: [['u>g', 'Hàng chục nghìn người bấm mua cùng lúc. Gateway chặn những ai bấm liên tục.'], ['g>s', 'Order service nhận yêu cầu.'], ['s>r', 'Một đoạn Lua trong Redis vừa kiểm tra vừa trừ kho trong một bước. Hết hàng thì báo ngay, 98% dừng ở đây.'], ['s>q', 'Người thắng suất được xếp vào hàng đợi và thấy "đặt thành công, đang tạo đơn".'], ['q>w', 'Worker lấy đơn ra theo tốc độ mà database chịu được.'], ['w>d', 'Ghi đơn vào SQL. Đơn trùng mã thì bỏ qua.']] },
    { n: 'Xem trang sản phẩm', s: [['u>cd', 'Ảnh và trang tĩnh lấy từ CDN.'], ['u>g', 'Giá và tình trạng còn hàng đi qua gateway.'], ['s>c', 'Thông tin sản phẩm đọc từ cache 10 giây.'], ['s>d', 'Cache trống thì đọc từ SQL.']] },
  ],
  chat: [
    { n: 'An gửi tin cho Bình', s: [['u>l', 'Điện thoại của An đã mở sẵn một kết nối WebSocket.'], ['l>w', 'Load balancer đã chọn server ít kết nối nhất khi An vào app.'], ['w>k', 'Server lưu tin vào Kafka trước rồi mới báo "đã gửi". Key là mã cuộc trò chuyện để giữ thứ tự.'], ['w>p', 'Bình đang nối vào server khác. Pub/Sub chuyển tin tới đúng server đó.'], ['k>a', 'Worker lưu tin lấy tin từ Kafka ra theo lô.'], ['a>d', 'Tin được cất lâu dài vào hộp thư.'], ['k>b', 'Song song, worker khác kiểm tra Bình có đang offline không.'], ['b>e', 'Offline thì gửi thông báo đẩy qua Apple hoặc Google.']] },
    { n: 'Bình mở app sau khi offline', s: [['u>l', 'App nối lại và gửi mã của tin cuối cùng đã nhận.'], ['l>w', 'Vào một Chat server bất kỳ.'], ['w>d', 'Server đọc từ hộp thư mọi tin sau mốc đó và gửi xuống.']] },
  ],
  feed: [
    { n: 'Đăng bài mới', s: [['u>g', 'Người dùng bấm đăng.'], ['g>p', 'Post service nhận bài.'], ['p>d', 'Lưu bài viết. Người đăng thấy thành công ngay.'], ['p>k', 'Phát sự kiện "có bài mới".'], ['k>w', 'Fan-out worker nhận sự kiện.'], ['w>fo', 'Worker tra xem ai đang theo dõi người này.'], ['w>r', 'Chèn id bài viết vào bảng tin dựng sẵn của từng follower. Người quá nổi tiếng thì bỏ qua bước này.']] },
    { n: 'Mở bảng tin', s: [['u>g', 'Mở app, yêu cầu bảng tin.'], ['g>f', 'Feed service xử lý lượt đọc.'], ['f>r', 'Bảng tin đã dựng sẵn trong Redis, chỉ cần một lần đọc.'], ['f>d', 'Lấy thêm bài của người nổi tiếng từ database rồi trộn vào.'], ['u>cd', 'Ảnh và video trong bài lấy từ CDN.']] },
  ],
  video: [
    { n: 'Tải video lên', s: [['u>g', 'Creator xin tải video.'], ['g>s', 'Video service tạo bản ghi và cấp một link tải có hạn dùng.'], ['s>d', 'Lưu tiêu đề, mô tả, trạng thái "đang tải".'], ['u>b', 'File đi thẳng từ máy creator lên object storage, chia nhiều phần, không qua server.'], ['b>q', 'File đủ thì object storage tự báo vào hàng đợi.'], ['q>w', 'Worker nhận việc chuyển mã.'], ['w>b', 'Xuất ra nhiều độ phân giải, cắt thành đoạn vài giây và lưu lại.'], ['w>d', 'Đổi trạng thái thành "sẵn sàng xem".']] },
    { n: 'Xem video', s: [['u>g', 'Mở trang video.'], ['g>s', 'Video service lấy thông tin video.'], ['s>c', 'Tiêu đề và danh sách độ phân giải thường có trong cache.'], ['u>cd', 'Player tải từng đoạn video từ CDN, mạng yếu thì đổi sang đoạn nhẹ hơn.'], ['cd>b', 'CDN chưa có đoạn đó thì lấy từ object storage một lần rồi giữ lại.']] },
  ],
  adclick: [
    { n: 'Có người click quảng cáo', s: [['u>g', 'Click gửi về kèm impressionId đã ký.'], ['g>s', 'Click service nhận.'], ['s>i', 'Kiểm tra impressionId này đã đếm chưa. Rồi thì bỏ qua.'], ['s>k', 'Đưa click vào Kafka. Key là mã quảng cáo cộng số ngẫu nhiên, để quảng cáo hot không dồn vào một chỗ.'], ['k>b', 'Lưu bản gốc của mọi click để cuối ngày đối soát.'], ['k>f', 'Bộ xử lý dòng gộp click theo từng phút.'], ['f>d', 'Chỉ ghi số tổng, ít hơn hàng trăm lần so với ghi từng click.']] },
    { n: 'Nhà quảng cáo xem báo cáo', s: [['u>g', 'Mở trang báo cáo.'], ['g>a', 'Service báo cáo tách riêng với luồng click.'], ['a>c', 'Các truy vấn hay dùng có trong cache.'], ['a>d', 'Còn lại đọc số đã gộp sẵn theo phút, không phải cộng từng click.']] },
  ],
  limit: [
    { n: 'Một request đi qua bộ giới hạn', s: [['u>l', 'Request tới, có thể từ người thật hoặc bot.'], ['l>r', 'Load balancer chia cho một trong bốn máy rate limiter.'], ['r>k', 'Máy đó trừ một token của user trong Redis bằng Lua. Cả bốn máy dùng chung một con số.'], ['@r', 'Hết token thì trả 429 kèm thời gian chờ. Request dừng tại đây, API không hề biết.'], ['r>s', 'Còn token thì cho đi tiếp vào API.'], ['s>c', 'API tìm dữ liệu trong cache trước.'], ['s>d', 'Không có, hoặc là lệnh ghi, thì xuống database.']] },
  ],
  noti: [
    { n: 'Gửi một thông báo', s: [['u>g', 'Một service nội bộ yêu cầu gửi thông báo. Gateway giới hạn mỗi team gửi bao nhiêu.'], ['g>s', 'Notification API kiểm tra mã thông báo để không nhận trùng.'], ['s>d', 'Ghi lại lịch sử, trạng thái "chờ gửi".'], ['s>k', 'Đưa vào Kafka rồi trả lời ngay. Bên gọi không phải chờ nhà mạng.'], ['k>a', 'Worker push đọc theo nhịp riêng.'], ['a>x', 'Gửi qua Apple hoặc Google.'], ['k>b', 'Worker SMS đọc độc lập, nên SMS nghẽn không chặn push.'], ['b>y', 'Nhà mạng sập thì circuit breaker ngắt, worker chờ rồi thử lại.'], ['k>q', 'Tin hỏng nhiều lần được chuyển sang DLQ.']] },
  ],
  jobs: [
    { n: 'Đặt lịch và chạy một job', s: [['u>g', 'Người dùng đặt "chạy lúc 9:00".'], ['g>s', 'Job API kiểm tra và nhận lịch.'], ['s>d', 'Lưu job, xếp theo khung giờ để lúc tìm không phải quét cả bảng.'], ['c>k', 'Hai scheduler cùng chạy, bản nào giữ được khoá thì làm leader.'], ['d>c', 'Leader lấy trước các job sắp tới giờ.'], ['c>q', 'Đẩy job vào hàng đợi với độ trễ vừa đủ để hiện ra đúng 9:00.'], ['q>w', 'Worker nhận job. Chết giữa chừng thì job tự hiện lại cho worker khác.'], ['w>d', 'Chạy xong, ghi trạng thái "hoàn tất".'], ['w>x', 'Lỗi quá nhiều lần thì vào DLQ.']] },
  ],
  checkout: [
    { n: 'Khách bấm đặt hàng', s: [['u>n', 'DNS đưa khách tới region còn sống.'], ['n>g', 'Vào gateway của region đó.'], ['g>s', 'Order service điều phối ba bước của đơn hàng.'], ['s>i', 'Bước 1: nhờ Inventory service giữ hàng.'], ['i>t', 'Trừ tạm tồn kho, có khoá để không giữ quá số lượng.'], ['s>p', 'Bước 2: thu tiền. Quá 1 giây không trả lời thì bỏ, lỗi liên tục thì ngắt mạch.'], ['s>d', 'Bước 3: chốt đơn. Nếu bước 2 hỏng thì trả hàng về kho.'], ['d>k', 'Đơn đã chốt được phát thành sự kiện.'], ['k>w', 'Worker gửi email, tích điểm. Chậm cũng không ảnh hưởng khách.']] },
  ],
  crawler: [
    { n: 'Tải một trang web', s: [['u>q', 'Bắt đầu từ danh sách URL gốc.'], ['q>w', 'Worker lấy một URL. Chưa báo xong thì URL vẫn còn trong hàng đợi.'], ['w>r', 'Hỏi Redis: domain này vừa bị gọi chưa? Rồi thì để lại, chờ sau.'], ['w>e', 'Tải trang, có timeout vì nhiều trang treo mãi.'], ['w>b', 'Lưu HTML gốc. Phân tích lỗi thì làm lại từ đây, không phải tải lại.'], ['w>q2', 'Báo "trang này đã sẵn sàng để phân tích".'], ['q2>p', 'Worker phân tích lấy ra nội dung và các link.'], ['p>d', 'Link nào chưa từng thấy thì ghi lại.'], ['p>q', 'Link mới quay về hàng đợi đầu tiên, vòng lặp tiếp tục.']] },
  ],
};
if (typeof module !== 'undefined') module.exports = { DEFS, CONCEPTS, KNOW, FLOWS };
