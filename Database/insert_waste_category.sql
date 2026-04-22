--
-- PostgreSQL database dump
--

\restrict OjLtwbFsFMuJ5ClqQRNTFfnYrriIBvU9Fvj2QxwjQbSXWzXdWcAQqXlI7OdyUQ3

-- Dumped from database version 16.13
-- Dumped by pg_dump version 16.13

-- Started on 2026-04-22 10:19:31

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
-- TOC entry 4894 (class 0 OID 16427)
-- Dependencies: 218
-- Data for Name: waste_categories; Type: TABLE DATA; Schema: public; Owner: postgres
--

INSERT INTO public.waste_categories (id, name, description, created_at) VALUES (1, 'plastic', 'Nhựa có thể tái chế', '2026-04-17 14:45:06.153775');
INSERT INTO public.waste_categories (id, name, description, created_at) VALUES (2, 'metal', 'Kim loại tái chế', '2026-04-17 14:45:06.153775');
INSERT INTO public.waste_categories (id, name, description, created_at) VALUES (3, 'paper', 'Giấy và carton', '2026-04-17 14:45:06.153775');
INSERT INTO public.waste_categories (id, name, description, created_at) VALUES (4, 'glass', 'Thủy tinh', '2026-04-17 14:45:06.153775');
INSERT INTO public.waste_categories (id, name, description, created_at) VALUES (5, 'organic', 'Rác hữu cơ (compost)', '2026-04-17 14:45:06.153775');
INSERT INTO public.waste_categories (id, name, description, created_at) VALUES (6, 'hazardous', 'Rác nguy hại', '2026-04-17 14:45:06.153775');
INSERT INTO public.waste_categories (id, name, description, created_at) VALUES (7, 'other', 'Không tái chế', '2026-04-17 14:45:06.153775');


--
-- TOC entry 4900 (class 0 OID 0)
-- Dependencies: 217
-- Name: waste_categories_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.waste_categories_id_seq', 7, true);


-- Completed on 2026-04-22 10:19:32

--
-- PostgreSQL database dump complete
--

\unrestrict OjLtwbFsFMuJ5ClqQRNTFfnYrriIBvU9Fvj2QxwjQbSXWzXdWcAQqXlI7OdyUQ3

