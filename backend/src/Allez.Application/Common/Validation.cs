using FluentValidation;
using FluentValidation.Results;

namespace Allez.Application.Common;

public static class Validation
{
    /// <summary>For rules that need the database, reported in the same shape as validator errors.</summary>
    public static ValidationException Error(string property, string message) =>
        new([new ValidationFailure(property, message)]);

    public static IRuleBuilderOptions<T, short> ValidGrade<T>(this IRuleBuilder<T, short> rule) =>
        rule.InclusiveBetween(Domain.Gyms.Grade.Min, Domain.Gyms.Grade.Max);

    /// <summary>A missing date binds as 0001-01-01, so this also catches omitted values.</summary>
    public static IRuleBuilderOptions<T, DateOnly> ValidDate<T>(this IRuleBuilder<T, DateOnly> rule) =>
        rule.InclusiveBetween(new DateOnly(2000, 1, 1), new DateOnly(2100, 1, 1));
}
