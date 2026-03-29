CREATE SCHEMA IF NOT EXISTS whatsapp;

CREATE TABLE IF NOT EXISTS whatsapp.numbers(
    id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
    created_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP,
    updated_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP,
    deleted_at timestamp with time zone,
    company_id uuid NOT NULL,
    agent_id uuid NOT NULL,
    number varchar(255) NOT NULL,
    platform varchar(50) NOT NULL,
    metadata jsonb NOT NULL
);

CREATE TABLE IF NOT EXISTS whatsapp.agents(
    id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
    created_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP,
    updated_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP,
    deleted_at timestamp with time zone,
    name varchar(255) NOT NULL,
    instructions text NOT NULL,
    config jsonb NOT NULL,
    tools jsonb NOT NULL,
    tools_meta jsonb NOT NULL,
    metadata jsonb NOT NULL
);

CREATE TABLE IF NOT EXISTS whatsapp.messages(
    id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
    created_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP,
    updated_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP,
    deleted_at timestamp with time zone,
    agent_id uuid NOT NULL,
    user_id varchar(255) NOT NULL,
    role varchar(50) NOT NULL,
    type varchar(50) NOT NULL,
    content text NOT NULL,
    metadata jsonb NOT NULL
);

