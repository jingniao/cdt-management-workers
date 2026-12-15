-- Enable power notices on both new and existing panels.
INSERT INTO settings(key, value) VALUES('notify_on_power', '1') ON CONFLICT(key) DO NOTHING;
