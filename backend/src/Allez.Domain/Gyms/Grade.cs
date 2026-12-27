namespace Allez.Domain.Gyms;

/// <summary>V-grades are stored as numbers so they sort and aggregate: VB is -1, V0 is 0, up to V17.</summary>
public static class Grade
{
    public const short Min = -1;
    public const short Max = 17;
}
