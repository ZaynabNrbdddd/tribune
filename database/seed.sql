-- Tribune - Données initiales
-- 30 sujets publics dans l'esprit des concours d'éloquence

USE tribune;

INSERT INTO sujets (titre, theme, est_public, utilisateur_id) VALUES
  -- Philosophie
  ('Faut-il toujours dire la vérité ?',                        'philosophie', 1, NULL),
  ('Peut-on choisir ses convictions ?',                        'philosophie', 1, NULL),
  ('La liberté existe-t-elle vraiment ?',                      'philosophie', 1, NULL),
  ('L''oubli est-il une forme de sagesse ?',                   'philosophie', 1, NULL),
  ('Peut-on se mentir à soi-même ?',                           'philosophie', 1, NULL),
  ('Est-il raisonnable d''espérer ?',                          'philosophie', 1, NULL),
  ('La mémoire est-elle un fardeau ?',                         'philosophie', 1, NULL),

  -- Société
  ('La désobéissance est-elle parfois un devoir ?',            'société',     1, NULL),
  ('Le progrès rend-il l''homme meilleur ?',                   'société',     1, NULL),
  ('Le travail est-il une nécessité ou une valeur ?',          'société',     1, NULL),
  ('Faut-il être nombreux pour avoir raison ?',                'société',     1, NULL),
  ('Doit-on toujours obéir à la loi ?',                        'société',     1, NULL),
  ('Le bonheur est-il une affaire privée ?',                   'société',     1, NULL),
  ('La technique nous libère-t-elle du travail ?',             'société',     1, NULL),

  -- Art
  ('L''art peut-il changer le monde ?',                        'art',         1, NULL),
  ('Faut-il avoir vécu pour comprendre la littérature ?',      'art',         1, NULL),
  ('La beauté est-elle dans l''oeil de celui qui regarde ?',   'art',         1, NULL),
  ('Une oeuvre d''art peut-elle être immmorale ?',             'art',         1, NULL),

  -- Existence
  ('Faut-il avoir peur de l''ennui ?',                         'existence',   1, NULL),
  ('Peut-on être heureux seul ?',                              'existence',   1, NULL),
  ('L''enfance est-elle le seul paradis perdu ?',              'existence',   1, NULL),
  ('Le temps perdu est-il vraiment perdu ?',                   'existence',   1, NULL),
  ('Peut-on aimer quelqu''un que l''on ne comprend pas ?',     'existence',   1, NULL),
  ('Peut-on vivre sans croire en quelque chose ?',             'existence',   1, NULL),
  ('Faut-il des héros ?',                                      'existence',   1, NULL),

  -- Éthique
  ('Le silence est-il une forme de courage ?',                 'éthique',     1, NULL),
  ('Qu''est-ce qu''une vie réussie ?',                         'éthique',     1, NULL),
  ('La justice et le droit sont-ils toujours la même chose ?', 'éthique',     1, NULL),
  ('Peut-on tout pardonner ?',                                 'éthique',     1, NULL),
  ('Peut-on aimer sans souffrir ?',                            'éthique',     1, NULL);
