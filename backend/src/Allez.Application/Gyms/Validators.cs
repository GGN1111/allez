using Allez.Application.Common;
using FluentValidation;

namespace Allez.Application.Gyms;

public sealed class GymInputValidator : AbstractValidator<GymInput>
{
    public GymInputValidator()
    {
        RuleFor(x => x.Name).NotEmpty().MaximumLength(100);
        RuleFor(x => x.City).NotEmpty().MaximumLength(100);
    }
}

public sealed class WallInputValidator : AbstractValidator<WallInput>
{
    public WallInputValidator()
    {
        RuleFor(x => x.GymId).NotEmpty();
        RuleFor(x => x.Name).NotEmpty().MaximumLength(100);
        RuleFor(x => x.SortOrder).InclusiveBetween(0, 10_000);
    }
}

public sealed class ProblemInputValidator : AbstractValidator<ProblemInput>
{
    public ProblemInputValidator()
    {
        RuleFor(x => x.WallId).NotEmpty();
        RuleFor(x => x.Name).MaximumLength(100);
        RuleFor(x => x.Grade).ValidGrade();
        RuleFor(x => x.Color).NotEmpty().MaximumLength(30);
        RuleFor(x => x.SetterName).NotEmpty().MaximumLength(100);
        RuleFor(x => x.DateSet).ValidDate();
    }
}
