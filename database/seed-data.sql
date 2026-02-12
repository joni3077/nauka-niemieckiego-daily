-- ============================================
-- SEED DATA — 72 slowa (24 per level)
-- 80% potoczne/codzienne, 20% formalne
-- ============================================

-- Sprawdz czy dane juz istnieja
INSERT OR IGNORE INTO vocabulary_words (id, word, translation, level, category) VALUES

-- === B1 (24 slowa) ===
-- Potoczne/Codzienne (19)
(1,  'die Verabredung',     'umówione spotkanie',      'B1', 'codzienne'),
(2,  'der Ausflug',         'wycieczka',               'B1', 'codzienne'),
(3,  'die Erfahrung',       'doświadczenie',           'B1', 'codzienne'),
(4,  'sich beschweren',     'skarżyć się',             'B1', 'potoczne'),
(5,  'der Vorschlag',       'propozycja',              'B1', 'codzienne'),
(6,  'enttäuscht',          'rozczarowany',            'B1', 'potoczne'),
(7,  'die Gelegenheit',     'okazja',                  'B1', 'codzienne'),
(8,  'sich gewöhnen an',    'przyzwyczaić się do',     'B1', 'codzienne'),
(9,  'die Unterkunft',      'zakwaterowanie',          'B1', 'codzienne'),
(10, 'begeistert',          'zachwycony',              'B1', 'potoczne'),
(11, 'der Zusammenhang',    'związek/kontekst',        'B1', 'codzienne'),
(12, 'sich entscheiden',    'zdecydować się',          'B1', 'codzienne'),
(13, 'die Verspätung',      'spóźnienie',              'B1', 'codzienne'),
(14, 'überrascht',          'zaskoczony',              'B1', 'potoczne'),
(15, 'der Eindruck',        'wrażenie',                'B1', 'codzienne'),
(16, 'sich verabreden',     'umówić się',              'B1', 'potoczne'),
(17, 'die Stimmung',        'nastrój/atmosfera',       'B1', 'potoczne'),
(18, 'allmählich',           'stopniowo',               'B1', 'codzienne'),
(19, 'der Unterschied',     'różnica',                 'B1', 'codzienne'),
-- Formalne (5)
(20, 'die Mitteilung',      'zawiadomienie/komunikat', 'B1', 'formalne'),
(21, 'sich bewerben um',    'ubiegać się o',           'B1', 'formalne'),
(22, 'die Vereinbarung',    'umowa/porozumienie',      'B1', 'formalne'),
(23, 'berücksichtigen',     'uwzględniać',             'B1', 'formalne'),
(24, 'die Anforderung',     'wymaganie',               'B1', 'formalne'),

-- === B2 (24 slowa) ===
-- Potoczne/Codzienne (19)
(25, 'die Auseinandersetzung', 'spór/dyskusja',        'B2', 'codzienne'),
(26, 'beeindruckend',         'imponujący',             'B2', 'potoczne'),
(27, 'die Herausforderung',   'wyzwanie',               'B2', 'codzienne'),
(28, 'sich auseinandersetzen', 'zmierzyć się z czymś',  'B2', 'codzienne'),
(29, 'der Anspruch',          'roszczenie/wymaganie',   'B2', 'codzienne'),
(30, 'überwältigend',         'przytłaczający',         'B2', 'potoczne'),
(31, 'die Voraussetzung',     'warunek wstępny',        'B2', 'codzienne'),
(32, 'sich durchsetzen',      'przeforsować/przebić się','B2', 'potoczne'),
(33, 'der Gesichtspunkt',     'punkt widzenia',         'B2', 'codzienne'),
(34, 'ausschlaggebend',       'decydujący',             'B2', 'codzienne'),
(35, 'die Wahrnehmung',       'postrzeganie',           'B2', 'codzienne'),
(36, 'in Betracht ziehen',    'brać pod uwagę',         'B2', 'potoczne'),
(37, 'der Zeitaufwand',       'nakład czasu',            'B2', 'codzienne'),
(38, 'naheliegend',           'oczywisty/nasuwający się','B2', 'potoczne'),
(39, 'die Einschränkung',     'ograniczenie',            'B2', 'codzienne'),
(40, 'zurechtkommen',         'radzić sobie',            'B2', 'potoczne'),
(41, 'der Stellenwert',       'znaczenie/ranga',         'B2', 'codzienne'),
(42, 'nachvollziehbar',       'zrozumiały/do pojęcia',  'B2', 'potoczne'),
(43, 'die Gegebenheit',       'okoliczność/stan rzeczy', 'B2', 'codzienne'),
-- Formalne (5)
(44, 'die Bestimmung',        'przepis/postanowienie',  'B2', 'formalne'),
(45, 'in Anspruch nehmen',    'korzystać z/żądać',      'B2', 'formalne'),
(46, 'die Stellungnahme',     'stanowisko/opinia',      'B2', 'formalne'),
(47, 'gewährleisten',         'zapewnić/gwarantować',   'B2', 'formalne'),
(48, 'die Zuständigkeit',     'kompetencja/właściwość',  'B2', 'formalne'),

-- === C1 (24 slowa) ===
-- Potoczne/Codzienne (19)
(49, 'die Begebenheit',       'zdarzenie/wydarzenie',   'C1', 'codzienne'),
(50, 'schier',                'niemal/prawie',          'C1', 'potoczne'),
(51, 'die Geringschätzung',   'lekceważenie',           'C1', 'codzienne'),
(52, 'sich verausgaben',      'wyczerpać się',          'C1', 'potoczne'),
(53, 'der Trugschluss',       'złudne wnioskowanie',    'C1', 'codzienne'),
(54, 'unumstritten',          'bezsporny',              'C1', 'codzienne'),
(55, 'die Befangenheit',      'stronniczość/nieśmiałość','C1', 'codzienne'),
(56, 'sich hervortun',        'wyróżniać się',          'C1', 'potoczne'),
(57, 'der Sachverhalt',       'stan faktyczny',         'C1', 'codzienne'),
(58, 'unverblümt',            'bez ogródek/wprost',     'C1', 'potoczne'),
(59, 'die Zweckmäßigkeit',    'celowość',               'C1', 'codzienne'),
(60, 'sich anschicken',       'zabierać się do',        'C1', 'potoczne'),
(61, 'der Missstand',         'nadużycie/zło',          'C1', 'codzienne'),
(62, 'aufschlussreich',       'pouczający/odkrywczy',   'C1', 'codzienne'),
(63, 'die Besonnenheit',      'rozwaga/roztropność',    'C1', 'codzienne'),
(64, 'ins Gewicht fallen',    'mieć znaczenie',         'C1', 'potoczne'),
(65, 'der Werdegang',         'przebieg kariery/rozwój','C1', 'codzienne'),
(66, 'ungeachtet',            'pomimo/bez względu na',  'C1', 'codzienne'),
(67, 'die Beschaffenheit',    'właściwość/charakter',   'C1', 'codzienne'),
-- Formalne (5)
(68, 'die Erörterung',        'rozprawa/dyskusja',     'C1', 'formalne'),
(69, 'in Anbetracht',         'zważywszy na',           'C1', 'formalne'),
(70, 'die Inanspruchnahme',   'skorzystanie z czegoś',  'C1', 'formalne'),
(71, 'obliegen',              'być obowiązkiem',        'C1', 'formalne'),
(72, 'die Rechtmäßigkeit',    'prawomocność/legalność', 'C1', 'formalne');
