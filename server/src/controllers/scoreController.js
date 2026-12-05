import ScoreService from '../services/scoreService.js';

export const saveScore = async (req, res, next) => {
  const { score } = req.body ?? {};

  if (!Number.isInteger(score) || score < 0) {
    return res.status(400).json({
      message: 'Données manquantes ou invalides : score doit être un entier positif'
    });
  }

  try {
    const { record, created } = await ScoreService.createScore({ score, userId: req.user.id });
    return res.status(created ? 201 : 200).json({
      message: created ? 'Score enregistré avec succès' : 'Score déjà enregistré',
      data: record
    });
  } catch (error) {
    return next(error);
  }
};

export const getTopThreeScores = async (req, res, next) => {
  try {
    // Always the authenticated player's scores, whatever :userId says.
    const topScores = await ScoreService.getTopThreeScores(req.user.id);
    return res.status(200).json(topScores);
  } catch (error) {
    return next(error);
  }
};

export const getLeaderboard = async (req, res, next) => {
  try {
    const leaderboard = await ScoreService.getLeaderboard();
    return res.status(200).json({ data: leaderboard });
  } catch (error) {
    return next(error);
  }
};
