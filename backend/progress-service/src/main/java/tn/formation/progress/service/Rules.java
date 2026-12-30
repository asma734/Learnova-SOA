package tn.formation.progress.service;

public final class Rules {
    public static final int PASS_SCORE = 70;
    public static int percent(int done, int total) { return total <= 0 ? 0 : done * 100 / total; }
    public static boolean completed(int done, int total) { return total > 0 && done == total; }
    public static boolean passed(Integer score) { return score != null && score >= PASS_SCORE; }
}
