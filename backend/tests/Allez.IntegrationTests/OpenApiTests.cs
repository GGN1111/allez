using System.Runtime.CompilerServices;
using System.Text.Json.Nodes;

namespace Allez.IntegrationTests;

/// <summary>
/// The web and mobile clients are generated from the committed openapi.json. This test fails when the API
/// changes without it. To accept a change, run the tests once with UPDATE_OPENAPI=1.
/// </summary>
public class OpenApiTests(ApiFactory factory) : IClassFixture<ApiFactory>
{
    [Fact]
    public async Task Committed_contract_matches_the_api()
    {
        var path = Path.GetFullPath(Path.Combine(
            Path.GetDirectoryName(ThisFile())!, "../../../packages/api-client/openapi.json"));
        var actual = Normalize(await factory.CreateClient().GetStringAsync("/swagger/v1/swagger.json"));

        if (Environment.GetEnvironmentVariable("UPDATE_OPENAPI") == "1")
            await File.WriteAllTextAsync(path, actual);

        Assert.True(File.Exists(path) && Normalize(await File.ReadAllTextAsync(path)) == actual,
            "The API no longer matches packages/api-client/openapi.json. Run the tests with UPDATE_OPENAPI=1 to update it.");
    }

    [Fact]
    public async Task Every_operation_has_a_unique_name_for_code_generation()
    {
        var document = JsonNode.Parse(await factory.CreateClient().GetStringAsync("/swagger/v1/swagger.json"))!;

        var names = document["paths"]!.AsObject()
            .SelectMany(path => path.Value!.AsObject())
            .Select(operation => (string?)operation.Value!["operationId"])
            .ToList();

        Assert.DoesNotContain(null, names);
        Assert.Equal(names.Count, names.Distinct().Count());
    }

    private static string Normalize(string json) =>
        JsonNode.Parse(json)!.ToJsonString(new() { WriteIndented = true }).ReplaceLineEndings("\n") + "\n";

    private static string ThisFile([CallerFilePath] string path = "") => path;
}
