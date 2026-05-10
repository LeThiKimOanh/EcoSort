-- Table: public.scan_history

-- DROP TABLE IF EXISTS public.scan_history;

CREATE TABLE IF NOT EXISTS public.scan_history (
    id integer NOT NULL DEFAULT nextval('scan_history_id_seq'::regclass),
    user_id UUID,

    image_url text COLLATE pg_catalog."default",
    prediction character varying(50) COLLATE pg_catalog."default",
    confidence double precision,
    item_id integer,
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT scan_history_pkey PRIMARY KEY (id),

    CONSTRAINT scan_history_item_id_fkey FOREIGN KEY (item_id)
        REFERENCES public.waste_items (id) MATCH SIMPLE
        ON UPDATE NO ACTION
        ON DELETE NO ACTION,

    CONSTRAINT scan_history_user_id_fkey FOREIGN KEY (user_id)
        REFERENCES public.users (id) MATCH SIMPLE
        ON UPDATE NO ACTION
        ON DELETE SET NULL
)

TABLESPACE pg_default;

ALTER TABLE IF EXISTS public.scan_history OWNER TO postgres;
