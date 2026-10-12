CREATE TABLE IF NOT EXISTS public.waste_actions (
    id SERIAL PRIMARY KEY,

    scan_id INTEGER NOT NULL,
    user_id UUID,

    action_type VARCHAR(20) NOT NULL,
    -- BINNED | POSTED | COLLECTED

    status VARCHAR(20) DEFAULT 'pending',
    -- pending | processing | done

    points INTEGER DEFAULT 0,

    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT fk_scan FOREIGN KEY (scan_id)
        REFERENCES public.scan_history (id)
        ON DELETE CASCADE,

    CONSTRAINT fk_waste_actions_user FOREIGN KEY (user_id)
        REFERENCES public.users (id)
        ON DELETE SET NULL
);
