using System.Text.Json;
using System.Text.Json.Serialization;

namespace Allez.Api.Common;

public static class JsonSetup
{
    public static IServiceCollection AddJson(this IServiceCollection services) =>
        services.ConfigureHttpJsonOptions(options =>
        {
            options.SerializerOptions.Converters.Add(new JsonStringEnumConverter(allowIntegerValues: false));
            options.SerializerOptions.Converters.Add(new NoNullCharactersConverter());
        });

    /// <summary>PostgreSQL text cannot hold U+0000. Refusing it here gives a 400 instead of a database error.</summary>
    private sealed class NoNullCharactersConverter : JsonConverter<string>
    {
        public override string? Read(ref Utf8JsonReader reader, Type type, JsonSerializerOptions options)
        {
            var value = reader.GetString();
            return value?.Contains('\0') == true
                ? throw new JsonException("Text must not contain null characters.")
                : value;
        }

        public override void Write(Utf8JsonWriter writer, string value, JsonSerializerOptions options) =>
            writer.WriteStringValue(value);
    }
}
