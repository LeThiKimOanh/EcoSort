--
-- PostgreSQL database dump
--

\restrict ZN9k09wB0yedcf4RyKapMmcdQ3e7Gi47rBQvViNgg09UXKpgPHSgUSQTQ2igUcr

-- Dumped from database version 16.13
-- Dumped by pg_dump version 16.13

-- Started on 2026-04-22 10:17:23

SET statement_timeout = 0;
SET lock_timeout = 0;
SET idle_in_transaction_session_timeout = 0;
SET client_encoding = 'UTF8';
SET standard_conforming_strings = on;
SELECT pg_catalog.set_config('search_path', '', false);
SET check_function_bodies = false;
SET xmloption = content;
SET client_min_messages = warning;
SET row_security = off;

--
-- TOC entry 4895 (class 0 OID 16437)
-- Dependencies: 220
-- Data for Name: waste_items; Type: TABLE DATA; Schema: public; Owner: postgres
--

INSERT INTO public.waste_items (id, name, category_id, is_recyclable, note, created_at, ai_label, disposal_instruction, description) VALUES (6, 'drink can', 2, true, NULL, '2026-04-17 14:45:06.153775', 'metal_can', 'Làm sạch lon (đổ hết nước, có thể rửa sơ)
Ép dẹp để tiết kiệm không gian
Phân loại vào rác tái chế (kim loại)
Không vứt chung với rác hữu cơ', 'Lon nước là vật chứa được làm chủ yếu từ nhôm hoặc thép, dùng để đựng các loại đồ uống như nước ngọt, bia, nước tăng lực,… Lon có đặc điểm nhẹ, bền và dễ vận chuyển.

Nhôm và kim loại trong lon là vật liệu có thể tái chế cao, giúp tiết kiệm tài nguyên và giảm lượng rác thải ra môi trường khi được xử lý đúng cách. ');
INSERT INTO public.waste_items (id, name, category_id, is_recyclable, note, created_at, ai_label, disposal_instruction, description) VALUES (16, 'electronic waste', 6, false, NULL, '2026-04-17 14:45:06.153775', 'e_waste', 'Không vứt chung với rác sinh hoạt
Thu gom riêng và mang đến các điểm thu hồi rác điện tử
Không tự ý tháo rời hoặc đốt
Tái chế tại các cơ sở chuyên dụng', 'Rác thải điện tử là các thiết bị điện tử đã hỏng, lỗi thời hoặc không còn sử dụng, như điện thoại, máy tính, tivi, pin, linh kiện điện tử,… Đây là loại rác chứa nhiều kim loại nặng và chất độc hại như chì, thủy ngân, cadmium.

Nếu không được xử lý đúng cách, rác thải điện tử có thể gây ô nhiễm nghiêm trọng đến môi trường và ảnh hưởng đến sức khỏe con người. Tuy nhiên, trong đó cũng có nhiều vật liệu có giá trị có thể tái chế và tái sử dụng.');
INSERT INTO public.waste_items (id, name, category_id, is_recyclable, note, created_at, ai_label, disposal_instruction, description) VALUES (15, 'battery', 6, false, NULL, '2026-04-17 14:45:06.153775', 'battery', 'Không vứt chung với rác sinh hoạt
Thu gom riêng và mang đến điểm thu hồi pin đã qua sử dụng
Không đốt hoặc phá hủy pin
Có thể tái chế tại các cơ sở xử lý chuyên dụng', 'Pin là thiết bị lưu trữ và cung cấp năng lượng điện, thường được sử dụng trong các thiết bị điện tử như điều khiển, đồng hồ, điện thoại, laptop,… Pin có nhiều loại như pin tiểu, pin sạc, pin lithium, v.v.

Pin chứa các hóa chất và kim loại nặng (như chì, thủy ngân, cadmium), vì vậy được xếp vào rác thải nguy hại. Nếu không được xử lý đúng cách, pin có thể gây ô nhiễm môi trường đất và nước, đồng thời ảnh hưởng đến sức khỏe con người.');
INSERT INTO public.waste_items (id, name, category_id, is_recyclable, note, created_at, ai_label, disposal_instruction, description) VALUES (13, 'glass bottle', 4, true, NULL, '2026-04-17 14:45:06.153775', 'glass', 'Rửa sạch trước khi bỏ
Phân loại vào thùng rác thủy tinh / tái chế
Không trộn với rác hữu cơ hoặc rác nguy hại', 'Chai thủy tinh là vật chứa được làm từ thủy tinh, thường dùng để đựng nước uống, nước ngọt, rượu, hoặc các loại chất lỏng khác. Chai có đặc điểm trong suốt hoặc có màu, bền, không bị ăn mòn bởi hóa chất và có thể tái sử dụng nhiều lần.
Thủy tinh là vật liệu có thể tái chế hoàn toàn, giúp giảm thiểu rác thải và tiết kiệm tài nguyên thiên nhiên. Tuy nhiên, chai thủy tinh cần được xử lý cẩn thận vì dễ vỡ và có thể gây nguy hiểm.');
INSERT INTO public.waste_items (id, name, category_id, is_recyclable, note, created_at, ai_label, disposal_instruction, description) VALUES (8, 'aluminum foil', 2, true, NULL, '2026-04-17 14:45:06.153775', 'metal', 'Nếu sạch: có thể phân loại vào rác tái chế (kim loại)
Nếu bẩn (dính thức ăn/dầu mỡ): bỏ vào rác thông thường
Nên làm sạch trước khi tái chế để tăng hiệu quả xử lý', 'Giấy bạc là một loại vật liệu mỏng được làm từ nhôm, thường được sử dụng để gói, bảo quản hoặc nấu ăn. Nó có đặc tính nhẹ, dễ uốn, chịu nhiệt tốt và không thấm nước.

Nhôm là vật liệu có thể tái chế, tuy nhiên giấy bạc đã qua sử dụng thường bị dính thức ăn hoặc dầu mỡ, làm giảm khả năng tái chế nếu không được làm sạch.');
INSERT INTO public.waste_items (id, name, category_id, is_recyclable, note, created_at, ai_label, disposal_instruction, description) VALUES (7, 'metal cap', 2, true, NULL, '2026-04-17 14:45:06.153775', 'metal', 'Làm sạch trước khi bỏ
Thu gom cùng rác tái chế (kim loại)
Nên bỏ chung với vật lớn hơn (ví dụ: để trong lon) để tránh thất lạc
Không vứt chung với rác hữu cơ', 'Nắp kim loại là phần nắp dùng để đậy kín chai hoặc lọ, thường được làm từ nhôm hoặc thép. Chúng thường xuất hiện ở chai nước ngọt, chai bia, chai thủy tinh hoặc một số loại thực phẩm đóng chai.

Nắp kim loại là vật liệu có thể tái chế, tuy nhiên kích thước nhỏ nên dễ bị thất lạc trong quá trình thu gom nếu không được xử lý đúng cách.');
INSERT INTO public.waste_items (id, name, category_id, is_recyclable, note, created_at, ai_label, disposal_instruction, description) VALUES (14, 'food waste', 5, false, NULL, '2026-04-17 14:45:06.153775', 'organic', 'Phân loại riêng khỏi rác tái chế và rác nguy hại
Có thể ủ làm phân hữu cơ (compost)
Bỏ vào thùng rác hữu cơ
Không trộn lẫn với nhựa, kim loại hoặc thủy tinh', 'Rác thải thực phẩm là các loại thức ăn thừa, vỏ rau củ, trái cây, xương, hoặc thực phẩm bị hư hỏng trong quá trình chế biến và sử dụng. Đây là loại rác hữu cơ, dễ phân hủy tự nhiên.

Nếu không được xử lý đúng cách, rác thực phẩm có thể gây mùi hôi, thu hút côn trùng và phát sinh khí gây ô nhiễm môi trường. Tuy nhiên, loại rác này có thể được tái sử dụng thông qua ủ phân compost hoặc làm thức ăn chăn nuôi.');
INSERT INTO public.waste_items (id, name, category_id, is_recyclable, note, created_at, ai_label, disposal_instruction, description) VALUES (18, 'cigarette', 7, false, NULL, '2026-04-17 14:45:06.153775', 'trash', 'Không vứt xuống đường, cống rãnh hoặc môi trường tự nhiên
Bỏ vào thùng rác đúng nơi quy định
Đảm bảo đã dập tắt hoàn toàn trước khi vứt
Không thể tái chế', 'Cigarette trong ngữ cảnh rác thải thường là đầu lọc thuốc lá đã qua sử dụng. Đầu lọc được làm từ sợi nhựa (cellulose acetate) và có thể chứa các chất độc hại từ quá trình hút thuốc.

Đây là loại rác khó phân hủy và chứa nhiều hóa chất độc hại, có thể gây ô nhiễm môi trường, đặc biệt là đất và nguồn nước nếu bị vứt bừa bãi.');
INSERT INTO public.waste_items (id, name, category_id, is_recyclable, note, created_at, ai_label, disposal_instruction, description) VALUES (11, 'cardboard', 3, true, NULL, '2026-04-17 14:45:06.153775', 'cardboard', 'Giữ khô, sạch trước khi bỏ
Gấp gọn để tiết kiệm không gian
Phân loại vào rác tái chế (giấy)
Nếu bị ướt hoặc bẩn nặng → bỏ vào rác thường', 'Cardboard là vật liệu giấy cứng, thường được sử dụng để làm thùng hộp đóng gói, vận chuyển hàng hóa. Nó nhẹ, bền và dễ tái chế, là một trong những loại rác thân thiện với môi trường nếu được xử lý đúng cách.

Bìa carton có thể được tái chế nhiều lần để sản xuất các sản phẩm giấy mới. Tuy nhiên, nếu bị dính nước, dầu mỡ hoặc thức ăn, khả năng tái chế sẽ giảm.');
INSERT INTO public.waste_items (id, name, category_id, is_recyclable, note, created_at, ai_label, disposal_instruction, description) VALUES (17, 'diaper', 7, false, NULL, '2026-04-17 14:45:06.153775', 'trash', 'Gói kín trước khi vứt để tránh mùi và vi khuẩn
Bỏ vào rác sinh hoạt (không tái chế)
Không xả xuống bồn cầu
Không trộn với rác tái chế', 'Diaper là sản phẩm vệ sinh dùng để thấm hút chất thải của trẻ em hoặc người lớn. Tã thường được làm từ nhiều lớp vật liệu như nhựa, bông, gel siêu thấm và giấy.

Tã đã qua sử dụng là rác thải không tái chế, có thể chứa vi khuẩn và mầm bệnh, gây ảnh hưởng đến môi trường và sức khỏe nếu không được xử lý đúng cách.');
INSERT INTO public.waste_items (id, name, category_id, is_recyclable, note, created_at, ai_label, disposal_instruction, description) VALUES (19, 'mixed trash', 7, false, NULL, '2026-04-17 14:45:06.153775', 'trash', 'Nên hạn chế tạo ra bằng cách phân loại rác ngay từ đầu
Bỏ vào thùng rác sinh hoạt chung
Không trộn thêm rác nguy hại (pin, hóa chất,…)
Ưu tiên tách riêng các vật liệu có thể tái chế trước khi bỏ', 'Rác thải hỗn hợp là các loại rác không được phân loại rõ ràng, bao gồm nhiều vật liệu khác nhau như nhựa, giấy, kim loại, thực phẩm,… bị trộn lẫn với nhau. Do không được tách riêng, loại rác này thường khó hoặc không thể tái chế hiệu quả.

Rác hỗn hợp nếu không được xử lý đúng cách sẽ làm tăng khối lượng rác chôn lấp và gây ảnh hưởng xấu đến môi trường.');
INSERT INTO public.waste_items (id, name, category_id, is_recyclable, note, created_at, ai_label, disposal_instruction, description) VALUES (10, 'carton', 3, true, NULL, '2026-04-17 14:45:06.153775', 'cardboard', 'Làm sạch (tráng sơ) trước khi bỏ
Ép dẹp để tiết kiệm không gian
Phân loại vào rác tái chế (nếu địa phương có xử lý carton nhiều lớp)
Nếu không → bỏ vào rác sinh hoạt', 'Carton thường là các loại hộp giấy dùng để đựng thực phẩm hoặc đồ uống như hộp sữa, nước trái cây,… Loại này thường được làm từ giấy kết hợp với nhựa hoặc nhôm để chống thấm.

Do cấu tạo nhiều lớp, carton khó tái chế hơn giấy thông thường, nhưng vẫn có thể tái chế tại các cơ sở chuyên dụng nếu được phân loại đúng cách.');
INSERT INTO public.waste_items (id, name, category_id, is_recyclable, note, created_at, ai_label, disposal_instruction, description) VALUES (9, 'paper', 3, true, NULL, '2026-04-17 14:45:06.153775', 'paper', 'Giữ giấy khô, sạch trước khi bỏ
Gấp gọn hoặc buộc lại
Phân loại vào rác tái chế (giấy)
Nếu giấy bẩn (dính thức ăn/dầu mỡ) → bỏ vào rác thường', 'Giấy là vật liệu được làm từ sợi thực vật, thường được sử dụng trong sách, báo, tài liệu, bao bì,… Đây là loại rác có thể tái chế cao và thân thiện với môi trường nếu được phân loại đúng cách.

Giấy có thể được tái chế nhiều lần để tạo ra sản phẩm mới. Tuy nhiên, giấy bị dính dầu mỡ, thức ăn hoặc hóa chất sẽ khó hoặc không thể tái chế.');
INSERT INTO public.waste_items (id, name, category_id, is_recyclable, note, created_at, ai_label, disposal_instruction, description) VALUES (12, 'paper cup', 3, true, NULL, '2026-04-17 14:45:06.153775', 'paper', 'Đổ hết nước, làm sạch sơ nếu có thể
Nếu địa phương có xử lý → phân loại vào rác tái chế
Nếu không → bỏ vào rác sinh hoạt
Không trộn với giấy sạch để tái chế', 'Cốc giấy là vật dụng dùng một lần, thường được làm từ giấy nhưng có phủ một lớp nhựa mỏng bên trong để chống thấm nước. Chúng được sử dụng phổ biến để đựng nước, cà phê, trà,…

Do có lớp phủ nhựa, cốc giấy khó tái chế hơn giấy thông thường và chỉ có thể tái chế tại các cơ sở chuyên dụng.');
INSERT INTO public.waste_items (id, name, category_id, is_recyclable, note, created_at, ai_label, disposal_instruction, description) VALUES (2, 'plastic bag', 1, true, NULL, '2026-04-17 14:45:06.153775', 'plastic_bag', 'Tái sử dụng nhiều lần nếu còn sạch và nguyên vẹn
Thu gom riêng và phân loại vào rác tái chế (nếu có)
Không vứt bừa bãi ra môi trường
Hạn chế sử dụng túi nhựa dùng một lần', 'Túi nhựa là vật dụng phổ biến dùng để đựng và vận chuyển hàng hóa. Chúng thường được làm từ polyethylene (PE), có đặc tính nhẹ, dẻo và chống nước.

Túi nhựa khó phân hủy trong môi trường tự nhiên, có thể tồn tại hàng trăm năm và gây ô nhiễm nghiêm trọng, đặc biệt là đối với đất và đại dương. Một số loại túi nhựa có thể tái chế, nhưng tỷ lệ tái chế thực tế còn thấp.');
INSERT INTO public.waste_items (id, name, category_id, is_recyclable, note, created_at, ai_label, disposal_instruction, description) VALUES (1, 'plastic bottle', 1, true, NULL, '2026-04-17 14:45:06.153775', 'plastic_bottle', 'Đổ hết chất lỏng còn lại
Rửa sạch nếu có thể
Ép dẹp để tiết kiệm không gian
Phân loại vào rác tái chế (nhựa)
Có thể tháo nắp và nhãn để tái chế hiệu quả hơn', 'Chai nhựa là vật chứa được làm từ các loại nhựa như PET, HDPE,… thường dùng để đựng nước uống, nước ngọt, dầu ăn hoặc các chất lỏng khác. Chúng nhẹ, bền và tiện lợi trong sử dụng.

Chai nhựa là vật liệu có thể tái chế, tuy nhiên nếu không được thu gom và xử lý đúng cách, chúng có thể gây ô nhiễm môi trường nghiêm trọng, đặc biệt là đại dương.');
INSERT INTO public.waste_items (id, name, category_id, is_recyclable, note, created_at, ai_label, disposal_instruction, description) VALUES (5, 'plastic cup', 1, true, NULL, '2026-04-17 14:45:06.153775', 'plastic', 'Đổ hết nước và làm sạch trước khi bỏ
Nếu sạch → phân loại vào rác tái chế (nhựa)
Nếu bẩn nhiều → bỏ vào rác sinh hoạt
Hạn chế sử dụng cốc nhựa dùng một lần', 'Cốc nhựa là vật dụng dùng để đựng đồ uống, thường được làm từ các loại nhựa như PP, PET hoặc PS. Chúng nhẹ, tiện lợi và phổ biến trong các quán nước, đồ uống mang đi.

Một số cốc nhựa có thể tái chế, nhưng nhiều loại (đặc biệt là cốc dùng một lần hoặc bị bẩn) thường khó tái chế trong thực tế và dễ trở thành rác thải gây ô nhiễm môi trường.');
INSERT INTO public.waste_items (id, name, category_id, is_recyclable, note, created_at, ai_label, disposal_instruction, description) VALUES (3, 'plastic wrapper', 1, true, NULL, '2026-04-17 14:45:06.153775', 'plastic', 'Không thể tái chế trong hầu hết trường hợp
Bỏ vào rác sinh hoạt
Không vứt bừa bãi ra môi trường
Hạn chế sử dụng sản phẩm có bao bì nhựa dùng một lần', 'Bao bì nhựa mỏng là lớp nhựa dùng để bọc thực phẩm hoặc sản phẩm như bánh kẹo, snack, mì gói,… Thường được làm từ nhựa mỏng nhiều lớp (multi-layer plastic), có đặc tính nhẹ, dẻo và chống ẩm tốt.

Loại bao bì này rất khó tái chế do cấu tạo nhiều lớp vật liệu khác nhau, vì vậy phần lớn sẽ trở thành rác thải không tái chế và gây ô nhiễm môi trường nếu không được xử lý đúng cách.');
INSERT INTO public.waste_items (id, name, category_id, is_recyclable, note, created_at, ai_label, disposal_instruction, description) VALUES (4, 'straw', 1, true, NULL, '2026-04-17 14:45:06.153775', 'plastic', 'Ống hút nhựa: bỏ vào rác sinh hoạt (không tái chế)
Ống hút giấy: có thể phân hủy, bỏ vào rác hữu cơ (nếu có)
Ống hút kim loại/tre: tái sử dụng nhiều lần
Hạn chế sử dụng ống hút nhựa dùng một lần', 'Ống hút là vật dụng dùng để uống nước, thường được làm từ nhựa, giấy, kim loại hoặc tre. Loại phổ biến nhất là ống hút nhựa dùng một lần, có đặc tính nhẹ và tiện lợi.

Ống hút nhựa khó tái chế do kích thước nhỏ và vật liệu nhẹ, dễ gây ô nhiễm môi trường, đặc biệt là đại dương và ảnh hưởng đến sinh vật biển.');


--
-- TOC entry 4901 (class 0 OID 0)
-- Dependencies: 219
-- Name: waste_items_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.waste_items_id_seq', 19, true);


-- Completed on 2026-04-22 10:17:23

--
-- PostgreSQL database dump complete
--

\unrestrict ZN9k09wB0yedcf4RyKapMmcdQ3e7Gi47rBQvViNgg09UXKpgPHSgUSQTQ2igUcr

