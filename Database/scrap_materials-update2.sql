-- Table: public.scrap_materials

-- DROP TABLE IF EXISTS public.scrap_materials;

CREATE TABLE IF NOT EXISTS public.scrap_materials
(
    id bigint NOT NULL DEFAULT nextval('scrap_materials_id_seq'::regclass),
    name character varying(150) COLLATE pg_catalog."default" NOT NULL,
    category_id integer,
    waste_item_id integer,
    description text COLLATE pg_catalog."default",
    unit character varying(30) COLLATE pg_catalog."default" NOT NULL DEFAULT 'kg'::character varying,
    min_price numeric(14,2),
    max_price numeric(14,2),
    image_url text COLLATE pg_catalog."default",
    is_active boolean NOT NULL DEFAULT true,
    created_at timestamp without time zone NOT NULL DEFAULT now(),
    updated_at timestamp without time zone NOT NULL DEFAULT now(),
    CONSTRAINT scrap_materials_pkey PRIMARY KEY (id),
    CONSTRAINT scrap_materials_waste_item_id_key UNIQUE (waste_item_id),
    CONSTRAINT scrap_materials_category_id_fkey FOREIGN KEY (category_id)
        REFERENCES public.waste_categories (id) MATCH SIMPLE
        ON UPDATE NO ACTION
        ON DELETE SET NULL,
    CONSTRAINT scrap_materials_waste_item_id_fkey FOREIGN KEY (waste_item_id)
        REFERENCES public.waste_items (id) MATCH SIMPLE
        ON UPDATE NO ACTION
        ON DELETE SET NULL,
    CONSTRAINT scrap_materials_max_price_check CHECK (max_price IS NULL OR max_price >= 0::numeric),
    CONSTRAINT scrap_materials_min_price_check CHECK (min_price IS NULL OR min_price >= 0::numeric),
    CONSTRAINT scrap_materials_price_range_check CHECK (min_price IS NULL OR max_price IS NULL OR min_price <= max_price)
)

TABLESPACE pg_default;

ALTER TABLE IF EXISTS public.scrap_materials
    OWNER to postgres;
-- Index: idx_scrap_materials_category_id

-- DROP INDEX IF EXISTS public.idx_scrap_materials_category_id;

CREATE INDEX IF NOT EXISTS idx_scrap_materials_category_id
    ON public.scrap_materials USING btree
    (category_id ASC NULLS LAST)
    WITH (fillfactor=100, deduplicate_items=True)
    TABLESPACE pg_default;
-- Index: idx_scrap_materials_is_active

-- DROP INDEX IF EXISTS public.idx_scrap_materials_is_active;

CREATE INDEX IF NOT EXISTS idx_scrap_materials_is_active
    ON public.scrap_materials USING btree
    (is_active ASC NULLS LAST)
    WITH (fillfactor=100, deduplicate_items=True)
    TABLESPACE pg_default;
-- Index: idx_scrap_materials_name

-- DROP INDEX IF EXISTS public.idx_scrap_materials_name;

CREATE INDEX IF NOT EXISTS idx_scrap_materials_name
    ON public.scrap_materials USING btree
    (lower(name::text) COLLATE pg_catalog."default" ASC NULLS LAST)
    WITH (fillfactor=100, deduplicate_items=True)
    TABLESPACE pg_default;