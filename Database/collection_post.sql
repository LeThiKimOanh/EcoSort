--
-- PostgreSQL database dump
--

\restrict ZJea8k4idcjWdvWpa3IKQr8JTdtBfxIG5JuRZ9lH3byE02EX1qhTyz6QhXHMyiJ

-- Dumped from database version 16.13
-- Dumped by pg_dump version 16.13

-- Started on 2026-10-18 13:16:30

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

SET default_tablespace = '';

SET default_table_access_method = heap;

--
-- TOC entry 233 (class 1259 OID 16572)
-- Name: collection_posts; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.collection_posts (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    user_id uuid NOT NULL,
    scan_id integer,
    title character varying(255) NOT NULL,
    description text,
    waste_type character varying(50) NOT NULL,
    quantity_value numeric(10,2),
    quantity_unit character varying(20),
    image_url text,
    address text NOT NULL,
    latitude numeric(10,7),
    longitude numeric(10,7),
    pickup_date date,
    pickup_time_from time without time zone,
    pickup_time_to time without time zone,
    contact_phone character varying(30),
    status character varying(30) DEFAULT 'OPEN'::character varying,
    collector_id uuid,
    eco_points integer DEFAULT 0,
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    updated_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    caption text,
    images text[],
    current_location_name text,
    start_date date,
    end_date date,
    likes_count integer DEFAULT 0,
    comments_count integer DEFAULT 0,
    shares_count integer DEFAULT 0,
    approval_status character varying(30) DEFAULT 'PENDING'::character varying,
    collection_status character varying(30) DEFAULT 'WAITING_COLLECTOR'::character varying,
    collector_completed_at timestamp with time zone,
    resident_confirmed_at timestamp with time zone,
    cancel_reason text,
    payment_method character varying(32) DEFAULT 'cash'::character varying NOT NULL,
    owner_hidden_at timestamp with time zone,
    collector_hidden_at timestamp with time zone,
    CONSTRAINT collection_posts_approval_check CHECK (((approval_status)::text = ANY ((ARRAY['PENDING'::character varying, 'APPROVED'::character varying, 'REJECTED'::character varying])::text[]))),
    CONSTRAINT collection_posts_collection_check CHECK (((collection_status)::text = ANY ((ARRAY['WAITING_COLLECTOR'::character varying, 'COLLECTING'::character varying, 'COMPLETED'::character varying, 'CANCELLED'::character varying])::text[])))
);


ALTER TABLE public.collection_posts OWNER TO postgres;

--
-- TOC entry 4996 (class 0 OID 16572)
-- Dependencies: 233
-- Data for Name: collection_posts; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.collection_posts (id, user_id, scan_id, title, description, waste_type, quantity_value, quantity_unit, image_url, address, latitude, longitude, pickup_date, pickup_time_from, pickup_time_to, contact_phone, status, collector_id, eco_points, created_at, updated_at, caption, images, current_location_name, start_date, end_date, likes_count, comments_count, shares_count, approval_status, collection_status, collector_completed_at, resident_confirmed_at, cancel_reason, payment_method, owner_hidden_at, collector_hidden_at) FROM stdin;
d4abe973-0a7d-4ff8-b593-0a0130a27b75	6d02ca58-ef87-437e-ae03-e00b619a1f9c	68	Cần thu gom plastic bottle	Đổ hết chất lỏng còn lại\r\nRửa sạch nếu có thể\r\nÉp dẹp để tiết kiệm không gian\r\nPhân loại vào rác tái chế (nhựa)\r\nCó thể tháo nắp và nhãn để tái chế hiệu quả hơn	plastic	20.00	kg	https://res.cloudinary.com/dk4atrobu/image/upload/v1778590521/ecosort/iplly2u0k1dfcbmsxxmd.png	P. Điện Bàn Đông P. Điện Bàn Đông	15.9688812	108.2572538	\N	\N	\N	0332199694	COMPLETED	83774d01-9858-4aae-ab52-9b5ad1de7675	80	2026-05-12 19:58:18.313045	2026-05-27 14:11:55.826226	Mình có số lượng chai nhựa cần thu gom	{https://res.cloudinary.com/dk4atrobu/image/upload/v1778590521/ecosort/iplly2u0k1dfcbmsxxmd.png}	\N	2026-05-13	2026-05-15	1	0	0	APPROVED	COMPLETED	2026-05-27 14:11:55.826226+07	\N	\N	cash	\N	\N
49ea85d5-9718-49a1-85fe-16db5a21ea47	b782cba1-486d-4d6c-ade4-149fe440a883	55	Cần thu gom paper	Giữ giấy khô, sạch trước khi bỏ\r\nGấp gọn hoặc buộc lại\r\nPhân loại vào rác tái chế (giấy)\r\nNếu giấy bẩn (dính thức ăn/dầu mỡ) → bỏ vào rác thường	paper	10.00	kg	https://res.cloudinary.com/dk4atrobu/image/upload/v1778131777/ecosort/ksnhshoyzrfj6izcnbrd.jpg	62 Trần Hưng Đạo Trần Hưng Đạo P. Điện Bàn Đông	15.9711543	108.2538998	\N	\N	\N	0332199694	COMPLETED	\N	56	2026-05-07 12:30:18.204783	2026-05-09 11:14:10.113272	Mình cần thu gom	{https://res.cloudinary.com/dk4atrobu/image/upload/v1778131777/ecosort/ksnhshoyzrfj6izcnbrd.jpg}	\N	2026-05-09	2026-05-14	2	1	1	PENDING	WAITING_COLLECTOR	\N	\N	\N	cash	\N	\N
2d9dbe45-7630-4487-a41a-5ddf2ab6505c	83774d01-9858-4aae-ab52-9b5ad1de7675	\N	Bài đăng thu gom	\N	plastic	10.00	kg	https://res.cloudinary.com/dk4atrobu/image/upload/v1778639829/ecosort/dkut132hv8pv0phw1jv2.jpg	62 Trần Hưng Đạo Trần Hưng Đạo P. Điện Bàn Đông	15.9711549	108.2539059	\N	\N	\N	0332199694	WAITING_COLLECTOR	\N	0	2026-05-13 09:37:12.687497	2026-05-13 09:37:12.687497	Mình cần người thu gom chai nhựa	{https://res.cloudinary.com/dk4atrobu/image/upload/v1778639829/ecosort/dkut132hv8pv0phw1jv2.jpg,https://res.cloudinary.com/dk4atrobu/image/upload/v1778639829/ecosort/vj66yinrhfnpeqyqrqod.png}	\N	2026-05-14	2026-05-16	0	0	0	PENDING	WAITING_COLLECTOR	\N	\N	\N	cash	\N	\N
44ac953c-c04e-48bd-bf89-cbfd41d1f0aa	83774d01-9858-4aae-ab52-9b5ad1de7675	59	Cần thu gom glass bottle	Rửa sạch trước khi bỏ\r\nPhân loại vào thùng rác thủy tinh / tái chế\r\nKhông trộn với rác hữu cơ hoặc rác nguy hại	glass	20.00	kg	https://res.cloudinary.com/dk4atrobu/image/upload/v1778167571/ecosort/y3y3ltrif2k7hqxv4nur.jpg	58 Trần Hưng Đạo Trần Hưng Đạo P. Điện Bàn Đông	15.9711543	108.2538998	\N	\N	\N	0987654321	Approved	\N	88	2026-05-07 22:27:55.404628	2026-05-09 11:30:40.711699	Ok nhé	{https://res.cloudinary.com/dk4atrobu/image/upload/v1778167571/ecosort/y3y3ltrif2k7hqxv4nur.jpg}	\N	2026-05-09	2026-05-11	0	0	0	PENDING	WAITING_COLLECTOR	\N	\N	\N	cash	\N	\N
7a769966-fa0e-4d4a-9bc6-e77a25239c83	b782cba1-486d-4d6c-ade4-149fe440a883	58	Cần thu gom glass bottle	Rửa sạch trước khi bỏ\r\nPhân loại vào thùng rác thủy tinh / tái chế\r\nKhông trộn với rác hữu cơ hoặc rác nguy hại	glass	6.00	kg	https://res.cloudinary.com/dk4atrobu/image/upload/v1778163907/ecosort/dse5gj1swmyhskcpdbku.jpg	62 Trần Hưng Đạo Trần Hưng Đạo P. Điện Bàn Đông	15.9711543	108.2538998	\N	\N	\N	0332199694	Approved	\N	81	2026-05-07 21:28:09.206835	2026-05-09 11:30:47.50038	Sắp tới có mình cần thu gom những loại này	{https://res.cloudinary.com/dk4atrobu/image/upload/v1778163907/ecosort/dse5gj1swmyhskcpdbku.jpg}	\N	2026-05-10	2026-05-13	2	2	0	PENDING	WAITING_COLLECTOR	\N	\N	\N	cash	\N	\N
5ddf1a87-8c46-4d6a-99af-04d4c0e8ad0b	b782cba1-486d-4d6c-ade4-149fe440a883	56	Cần thu gom paper	Giữ giấy khô, sạch trước khi bỏ\r\nGấp gọn hoặc buộc lại\r\nPhân loại vào rác tái chế (giấy)\r\nNếu giấy bẩn (dính thức ăn/dầu mỡ) → bỏ vào rác thường	paper	40.00	kg	https://res.cloudinary.com/dk4atrobu/image/upload/v1778139532/ecosort/yrej6gouemnf3rbsg6gg.jpg	62 Trần Hưng Đạo Trần Hưng Đạo P. Điện Bàn Đông	15.9711543	108.2538998	\N	\N	\N	0332199694	Rejected	\N	100	2026-05-07 14:40:30.031113	2026-05-09 11:30:59.20462	Mình cần bán một số lượng lớn giấy	{https://res.cloudinary.com/dk4atrobu/image/upload/v1778139532/ecosort/yrej6gouemnf3rbsg6gg.jpg}	\N	2026-05-10	2026-05-15	2	1	0	PENDING	WAITING_COLLECTOR	\N	\N	\N	cash	\N	\N
4f65add1-bd14-4b6d-9fa4-507330849c40	b782cba1-486d-4d6c-ade4-149fe440a883	62	Cần thu gom glass bottle	Rửa sạch trước khi bỏ\r\nPhân loại vào thùng rác thủy tinh / tái chế\r\nKhông trộn với rác hữu cơ hoặc rác nguy hại	plastic	5.00	kg	https://res.cloudinary.com/dk4atrobu/image/upload/v1778319259/ecosort/bhvk5zmqqxkcolnj9n0l.jpg	62 Trần Hưng Đạo Trần Hưng Đạo P. Điện Bàn Đông	15.9711519	108.2538895	\N	\N	\N	0332199694	OPEN	\N	61	2026-05-09 16:35:47.542282	2026-05-09 16:35:47.542282	hello	{https://res.cloudinary.com/dk4atrobu/image/upload/v1778319259/ecosort/bhvk5zmqqxkcolnj9n0l.jpg,https://res.cloudinary.com/dk4atrobu/image/upload/v1778319340/ecosort/bh0f9cdiwcqr6brvkbos.png,https://res.cloudinary.com/dk4atrobu/image/upload/v1778319345/ecosort/ehra9u6mh2w0qk1zcv35.heic,https://res.cloudinary.com/dk4atrobu/image/upload/v1778319340/ecosort/sogrhgcvkwinjxgfqodm.heic,https://res.cloudinary.com/dk4atrobu/image/upload/v1778319347/ecosort/qmpbgnsly7tnygfftoqq.heic}	\N	2026-05-10	2026-05-13	0	0	0	APPROVED	WAITING_COLLECTOR	\N	\N	\N	cash	\N	\N
742ff25e-5dde-4c39-970c-06173cfaa96b	b782cba1-486d-4d6c-ade4-149fe440a883	64	Cần thu gom paper	Giữ giấy khô, sạch trước khi bỏ\r\nGấp gọn hoặc buộc lại\r\nPhân loại vào rác tái chế (giấy)\r\nNếu giấy bẩn (dính thức ăn/dầu mỡ) → bỏ vào rác thường	paper	10.00	kg	https://res.cloudinary.com/dk4atrobu/image/upload/v1778335503/ecosort/t8vo5hdclk1jpaklfqxa.jpg	62 Trần Hưng Đạo Trần Hưng Đạo P. Điện Bàn Đông	15.9711519	108.2538895	\N	\N	\N	0332199694	OPEN	\N	84	2026-05-09 21:07:09.34399	2026-05-09 21:07:09.34399	hẹn chiều nay nha mọi người	{https://res.cloudinary.com/dk4atrobu/image/upload/v1778335503/ecosort/t8vo5hdclk1jpaklfqxa.jpg,https://res.cloudinary.com/dk4atrobu/image/upload/v1778335628/ecosort/r7bgkdcvubc6sc3yt8dj.png,https://res.cloudinary.com/dk4atrobu/image/upload/v1778335627/ecosort/j5w9slwljrwy2gchawtf.heic,https://res.cloudinary.com/dk4atrobu/image/upload/v1778335621/ecosort/rgu4aa48nrt0qchiz3gk.heic,https://res.cloudinary.com/dk4atrobu/image/upload/v1778335626/ecosort/mgisvi1dpvmhdk7kfxkz.heic}	\N	2026-05-10	2026-05-14	0	0	0	APPROVED	WAITING_COLLECTOR	\N	\N	\N	cash	\N	\N
d80fdb14-2732-4488-a045-608dd8203ed4	b782cba1-486d-4d6c-ade4-149fe440a883	\N	Bài đăng thu gom	ok nha	plastic	5.00	kg	https://res.cloudinary.com/dk4atrobu/image/upload/v1778398403/ecosort/euuliuw02drsqlwierql.png	62 Trần Hưng Đạo Trần Hưng Đạo P. Điện Bàn Đông	15.9711519	108.2538895	\N	\N	\N	0332199694	COMPLETED	83774d01-9858-4aae-ab52-9b5ad1de7675	0	2026-05-10 14:33:24.208448	2026-05-12 18:49:41.345297	hiii	{https://res.cloudinary.com/dk4atrobu/image/upload/v1778398403/ecosort/euuliuw02drsqlwierql.png,https://res.cloudinary.com/dk4atrobu/image/upload/v1778398397/ecosort/lds7lzsvsefkdrfmb6za.png}	\N	2026-05-11	2026-05-14	1	0	0	APPROVED	COMPLETED	2026-05-12 18:48:26.403232+07	2026-05-12 18:49:41.345297+07	\N	cash	\N	\N
cc7bbdde-11ea-4357-b1b7-408ebf050347	b782cba1-486d-4d6c-ade4-149fe440a883	\N	Bài đăng thu gom	Ai nhận thì liên hệ qua số mình nha	paper	20.00	kg	https://res.cloudinary.com/dk4atrobu/image/upload/v1778336571/ecosort/icelmuc44xn1dlqznbad.heic	62 Trần Hưng Đạo Trần Hưng Đạo P. Điện Bàn Đông	15.9711519	108.2538895	\N	\N	\N	0987634595	PENDING_USER_CONFIRM	\N	0	2026-05-09 21:22:59.750801	2026-05-10 12:21:15.377178	Chiều nay mình có 20kg giấy	{https://res.cloudinary.com/dk4atrobu/image/upload/v1778336571/ecosort/icelmuc44xn1dlqznbad.heic,https://res.cloudinary.com/dk4atrobu/image/upload/v1778336579/ecosort/eehlted9zvheuoo5h63j.heic,https://res.cloudinary.com/dk4atrobu/image/upload/v1778336578/ecosort/nbpzn0ofekih4rvsyaqh.heic}	\N	2026-05-09	2026-05-12	0	0	0	APPROVED	WAITING_COLLECTOR	\N	\N	\N	cash	\N	\N
4fe8ab9a-bc07-4870-b8c2-75e6a2cb17a0	b782cba1-486d-4d6c-ade4-149fe440a883	60	Cần thu gom drink can	Làm sạch lon (đổ hết nước, có thể rửa sơ)\r\nÉp dẹp để tiết kiệm không gian\r\nPhân loại vào rác tái chế (kim loại)\r\nKhông vứt chung với rác hữu cơ	plastic	15.00	kg	https://res.cloudinary.com/dk4atrobu/image/upload/v1778311038/ecosort/qt7nbn31nlvnyxytqmvc.png	62 Trần Hưng Đạo Trần Hưng Đạo P. Điện Bàn Đông	15.9711519	108.2538895	\N	\N	\N	033219694	Approved	\N	98	2026-05-09 14:18:23.309806	2026-05-09 14:18:58.771452	ok	{https://res.cloudinary.com/dk4atrobu/image/upload/v1778311038/ecosort/qt7nbn31nlvnyxytqmvc.png}	\N	2026-05-09	2026-05-11	0	0	0	APPROVED	WAITING_COLLECTOR	\N	\N	\N	cash	\N	\N
3495471f-e689-4563-a86b-7bc20e4e2864	b782cba1-486d-4d6c-ade4-149fe440a883	\N	Bài đăng thu gom	Không có mô tả	plastic	70.00	kg	https://res.cloudinary.com/dk4atrobu/image/upload/v1778337182/ecosort/y6b9jscfcqq5tuhq5djg.png	62 Trần Hưng Đạo Trần Hưng Đạo P. Điện Bàn Đông	15.9711519	108.2538895	\N	\N	\N	0123456789	COLLECTING	83774d01-9858-4aae-ab52-9b5ad1de7675	0	2026-05-09 21:33:03.10306	2026-05-12 18:47:41.684502	okkkkk	{https://res.cloudinary.com/dk4atrobu/image/upload/v1778337182/ecosort/y6b9jscfcqq5tuhq5djg.png,https://res.cloudinary.com/dk4atrobu/image/upload/v1778337180/ecosort/igtt2rzki6422oa7mcmj.png}	\N	2026-05-10	2026-05-18	0	0	0	APPROVED	COLLECTING	\N	\N	\N	cash	\N	\N
655b526c-1d88-4d1d-b041-988ef72a8927	6d02ca58-ef87-437e-ae03-e00b619a1f9c	\N	Bài đăng thu gom	không có gì	paper	10.00	kg	https://res.cloudinary.com/dk4atrobu/image/upload/v1778588215/ecosort/cnbeidig3n84gr4cawtg.png	Phan Thanh Giản Phan Thanh Giản P. Điện Bàn Đông	15.9689467	108.2570700	\N	\N	\N	0332199694	COMPLETED	83774d01-9858-4aae-ab52-9b5ad1de7675	0	2026-05-12 19:16:56.555521	2026-05-12 19:21:55.169207	okkkk	{https://res.cloudinary.com/dk4atrobu/image/upload/v1778588215/ecosort/cnbeidig3n84gr4cawtg.png,https://res.cloudinary.com/dk4atrobu/image/upload/v1778588215/ecosort/avsrawebzhoxs0yxhzn5.heic,https://res.cloudinary.com/dk4atrobu/image/upload/v1778588214/ecosort/vv7fhd9y55zn78jsfx2p.heic}	\N	2026-05-12	2026-05-13	0	0	0	APPROVED	COMPLETED	2026-05-12 19:21:31.260018+07	2026-05-12 19:21:55.169207+07	\N	cash	\N	\N
44b89b8b-5434-443c-a16a-e695479f7241	6d02ca58-ef87-437e-ae03-e00b619a1f9c	\N	Bài đăng thu gom	okk	plastic	30.00	kg	\N	Phan Thanh Giản Phan Thanh Giản P. Điện Bàn Đông	15.9689713	108.2571487	\N	\N	\N	0987654321	COMPLETED	b782cba1-486d-4d6c-ade4-149fe440a883	0	2026-05-12 19:25:46.307947	2026-05-12 19:26:33.618296	hdgsvbn	{}	\N	2026-05-12	2026-06-13	1	0	0	APPROVED	COMPLETED	2026-05-12 19:26:16.988309+07	2026-05-12 19:26:33.618296+07	\N	cash	\N	\N
7b189894-bfc2-4864-a5eb-393632afd1d4	b782cba1-486d-4d6c-ade4-149fe440a883	61	Cần thu gom drink can	Làm sạch lon (đổ hết nước, có thể rửa sơ)\r\nÉp dẹp để tiết kiệm không gian\r\nPhân loại vào rác tái chế (kim loại)\r\nKhông vứt chung với rác hữu cơ	plastic	5.00	kg	https://res.cloudinary.com/dk4atrobu/image/upload/v1778313748/ecosort/fh6hpgug19js8gfu9hat.png	62 Trần Hưng Đạo Trần Hưng Đạo P. Điện Bàn Đông	15.9711519	108.2538895	\N	\N	\N	0987654321	COLLECTING	83774d01-9858-4aae-ab52-9b5ad1de7675	97	2026-05-09 15:03:57.019407	2026-05-28 07:22:53.56397	okkk	{https://res.cloudinary.com/dk4atrobu/image/upload/v1778313748/ecosort/fh6hpgug19js8gfu9hat.png,https://res.cloudinary.com/dk4atrobu/image/upload/v1778313835/ecosort/i0wzhyfvcgxhcmxuupzf.png,https://res.cloudinary.com/dk4atrobu/image/upload/v1778313833/ecosort/qc30kmxst2bvlhyjdr0n.png,https://res.cloudinary.com/dk4atrobu/image/upload/v1778313836/ecosort/h9erlwqtl95lkniwud4h.png,https://res.cloudinary.com/dk4atrobu/image/upload/v1778313836/ecosort/sg0sfffsh7qvklkpzsr9.heic,https://res.cloudinary.com/dk4atrobu/image/upload/v1778313833/ecosort/ej3dirdldplzxhozszl6.png,https://res.cloudinary.com/dk4atrobu/image/upload/v1778313831/ecosort/sqnnoi0dohtgxc7ipsqn.png,https://res.cloudinary.com/dk4atrobu/image/upload/v1778313833/ecosort/rlz8gueuvqllqa1r0fbc.png}	\N	2026-05-10	2026-05-13	0	0	0	APPROVED	COLLECTING	\N	\N	\N	cash	\N	\N
65164edc-8fab-4c14-b45d-d423d7f2fa86	91cce3b2-d9ce-49ca-9ec6-c95e99cb3280	\N	Bài đăng thu gom	\N	plastic	\N	kg	https://res.cloudinary.com/dk4atrobu/image/upload/v1779928250/ecosort/t2xxl3wesmj4xgxoilnu.heic	P. Ngũ Hành Sơn P. Ngũ Hành Sơn	15.9746441	108.2521054	\N	\N	\N	0819381539	WAITING_COLLECTOR	\N	0	2026-05-28 07:30:52.269968	2026-05-28 07:30:52.269968	Tôi cần người đến thu gom chai nhựa	{https://res.cloudinary.com/dk4atrobu/image/upload/v1779928250/ecosort/t2xxl3wesmj4xgxoilnu.heic}	\N	2026-05-28	\N	0	0	0	APPROVED	WAITING_COLLECTOR	\N	\N	\N	cash	\N	\N
c0e9cab2-0a47-4df9-97d4-2bf68687d972	83774d01-9858-4aae-ab52-9b5ad1de7675	\N	Bài đăng thu gom	Có thể trực tiếp đến lấy	plastic	20.00	kg	https://res.cloudinary.com/dk4atrobu/image/upload/v1779928316/ecosort/owckcyy5t8gcujf6zvgc.jpg	P. Ngũ Hành Sơn P. Ngũ Hành Sơn	15.9746486	108.2521023	\N	\N	\N	0332199694	WAITING_COLLECTOR	\N	0	2026-05-28 07:31:57.866619	2026-05-28 07:31:57.866619	Mình cần người thu gom	{https://res.cloudinary.com/dk4atrobu/image/upload/v1779928316/ecosort/owckcyy5t8gcujf6zvgc.jpg,https://res.cloudinary.com/dk4atrobu/image/upload/v1779928315/ecosort/emgcdytakhtpmwji9kc4.jpg,https://res.cloudinary.com/dk4atrobu/image/upload/v1779928315/ecosort/rq83yy8lnyyoe9uuuhyb.jpg}	\N	2026-05-28	2026-05-29	0	0	0	APPROVED	WAITING_COLLECTOR	\N	\N	\N	cash	\N	\N
bc7ffb7f-78f1-4031-8f77-d99c3cfb8cd1	6d02ca58-ef87-437e-ae03-e00b619a1f9c	\N	Bài đăng thu gom	Có thể đến lấy trực tiếp	plastic	20.00	kg	https://res.cloudinary.com/dk4atrobu/image/upload/v1779928426/ecosort/ghekvek3pnclrnosxkjf.jpg	P. Ngũ Hành Sơn P. Ngũ Hành Sơn	15.9746586	108.2520907	\N	\N	\N	0332199694	COMPLETED	91cce3b2-d9ce-49ca-9ec6-c95e99cb3280	0	2026-05-28 07:33:47.206143	2026-05-28 07:35:24.45842	Mình cần thu gom chai nhựa	{https://res.cloudinary.com/dk4atrobu/image/upload/v1779928426/ecosort/ghekvek3pnclrnosxkjf.jpg,https://res.cloudinary.com/dk4atrobu/image/upload/v1779928425/ecosort/q1eaz4eivros0pzwfb3g.jpg,https://res.cloudinary.com/dk4atrobu/image/upload/v1779928426/ecosort/d2rcsfahrf9i2mu30bzr.jpg,https://res.cloudinary.com/dk4atrobu/image/upload/v1779928425/ecosort/et5riznfxfiq9jl1guwr.jpg}	\N	2026-05-28	2026-05-30	1	0	0	APPROVED	COMPLETED	2026-05-28 07:35:16.993262+07	2026-05-28 07:35:24.45842+07	\N	cash	\N	\N
31ca427c-844e-4424-af61-230ec3cdcfd7	6d02ca58-ef87-437e-ae03-e00b619a1f9c	\N	Bài đăng thu gom	ok	plastic	10.00	kg	https://res.cloudinary.com/dk4atrobu/image/upload/v1779934532/ecosort/shhwzr3z4lvtlq50h9y6.jpg	P. Ngũ Hành Sơn P. Ngũ Hành Sơn	15.9746645	108.2520966	\N	\N	\N	0332199694	COMPLETED	b782cba1-486d-4d6c-ade4-149fe440a883	0	2026-05-28 09:15:33.259691	2026-05-28 09:16:59.251678	Mình cần thu gom	{https://res.cloudinary.com/dk4atrobu/image/upload/v1779934532/ecosort/shhwzr3z4lvtlq50h9y6.jpg,https://res.cloudinary.com/dk4atrobu/image/upload/v1779934532/ecosort/bg2jjz5ces8zub3fi7yl.jpg,https://res.cloudinary.com/dk4atrobu/image/upload/v1779934532/ecosort/bllqdyo4lpkjvi9pxqyv.jpg}	\N	2026-05-28	2026-05-30	0	0	0	APPROVED	COMPLETED	2026-05-28 09:16:59.251678+07	\N	\N	cash	\N	\N
\.


--
-- TOC entry 4845 (class 2606 OID 16583)
-- Name: collection_posts collection_posts_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.collection_posts
    ADD CONSTRAINT collection_posts_pkey PRIMARY KEY (id);


--
-- TOC entry 4846 (class 1259 OID 16602)
-- Name: idx_collection_posts_created_at; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_collection_posts_created_at ON public.collection_posts USING btree (created_at DESC);


--
-- TOC entry 4847 (class 1259 OID 16599)
-- Name: idx_collection_posts_status; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_collection_posts_status ON public.collection_posts USING btree (status);


--
-- TOC entry 4848 (class 1259 OID 16600)
-- Name: idx_collection_posts_user; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_collection_posts_user ON public.collection_posts USING btree (user_id);


--
-- TOC entry 4849 (class 1259 OID 16601)
-- Name: idx_collection_posts_waste_type; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_collection_posts_waste_type ON public.collection_posts USING btree (waste_type);


--
-- TOC entry 4850 (class 2606 OID 16594)
-- Name: collection_posts fk_collection_post_collector; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.collection_posts
    ADD CONSTRAINT fk_collection_post_collector FOREIGN KEY (collector_id) REFERENCES public.users(id) ON DELETE SET NULL;


--
-- TOC entry 4851 (class 2606 OID 16589)
-- Name: collection_posts fk_collection_post_scan; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.collection_posts
    ADD CONSTRAINT fk_collection_post_scan FOREIGN KEY (scan_id) REFERENCES public.scan_history(id) ON DELETE SET NULL;


--
-- TOC entry 4852 (class 2606 OID 16584)
-- Name: collection_posts fk_collection_post_user; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.collection_posts
    ADD CONSTRAINT fk_collection_post_user FOREIGN KEY (user_id) REFERENCES public.users(id) ON DELETE CASCADE;


-- Completed on 2026-10-18 13:16:30

--
-- PostgreSQL database dump complete
--

\unrestrict ZJea8k4idcjWdvWpa3IKQr8JTdtBfxIG5JuRZ9lH3byE02EX1qhTyz6QhXHMyiJ

